import json
import sys
import tempfile
import unittest
from datetime import datetime, timezone
from pathlib import Path

RAIZ = Path(__file__).resolve().parent
sys.path.insert(0, str(RAIZ.parent / "scripts"))
import actualizar_noticias as an  # noqa: E402

XML = {n: (RAIZ / "datos" / f"{n}.xml").read_bytes() for n in ("google", "medio")}
AHORA = datetime(2026, 12, 1, 12, 0, tzinfo=timezone.utc)


def obtener(url):
    if url not in XML:
        raise OSError("caída")
    return XML[url]


class Pruebas(unittest.TestCase):
    def setUp(self):
        temporal = tempfile.TemporaryDirectory()
        self.addCleanup(temporal.cleanup)
        self.datos = Path(temporal.name)

    def correr(self, fuentes):
        return an.actualizar(fuentes, self.datos, obtener, AHORA)

    def noticias(self):
        return json.loads((self.datos / "noticias.json").read_text(encoding="utf-8"))["noticias"]

    def test_relevancia(self):
        self.assertTrue(an.es_relevante("Contaminación en el río Mapocho"))
        self.assertTrue(an.es_relevante("Anglo American explica incidente"))
        self.assertFalse(an.es_relevante("Anglo American informa producción de cobre"))
        self.assertFalse(an.es_relevante("Lluvias elevan las aguas del Mapocho"))
        self.assertFalse(an.es_relevante("Derrame de combustible en Valparaíso"))

    def test_descarta_otros_lugares(self):
        self.assertFalse(an.es_relevante("Derrame de aceite en el Cajón del Maipo"))
        self.assertFalse(an.es_relevante("Rotura de matriz en calle Mapocho"))

    def test_filtra_limpia_y_ordena(self):
        self.assertEqual(self.correr([(None, "google"), ("Medio Uno", "medio")]), 0)
        noticias = self.noticias()
        self.assertEqual([n["url"] for n in noticias],
                         ["https://uno.example/balance", "https://uno.example/nota"])
        self.assertEqual(noticias[1]["publicado"], "2026-11-26T12:00:00Z")
        self.assertLessEqual({"id", "titulo", "medio", "url", "publicado", "categorias"}, set(noticias[0]))

    def categorias(self, titulo, medio="Medio Uno", **extra):
        return an.clasificar({"titulo": titulo, "medio": medio, "url": "https://uno.example/x", **extra})

    def test_categorias_por_tema(self):
        casos = {
            "Gobierno presenta querella contra Anglo American": ["legales"],
            "Científicos toman muestras en la desembocadura del Maipo": ["cientificas"],
            "Colegio Médico advierte riesgos para la salud": ["salud"],
            "Piden no vender lechugas regadas por el Mapocho": ["alimentacion"],
            "Minsal pide no comercializar verduras": ["salud", "alimentacion"],
            "Municipio cierra el parque por el derrame": ["otras"],
            "Chile files criminal complaint against Anglo American": ["legales"],
            "Chile denuncia penalmente a ejecutivos": ["legales"],
            "SNA advierte caída en la demanda de verduras": ["alimentacion"],
        }
        for titulo, esperadas in casos.items():
            with self.subTest(titulo):
                self.assertEqual(self.categorias(titulo), esperadas)

    def test_internacionales_segun_el_medio(self):
        titulo = "Derrame en el río Mapocho"
        self.assertEqual(self.categorias(titulo, "EL PAÍS"), ["internacionales"])
        self.assertEqual(self.categorias(titulo, "Diario X", sitio="www.diariox.com.ar"), ["internacionales"])
        self.assertEqual(self.categorias(titulo, "CNN Chile", sitio="www.cnnchile.com"), ["otras"])
        self.assertEqual(self.categorias(titulo, "La Nación", sitio="www.lanacion.cl"), ["otras"])

    def test_relevancia_en_ingles(self):
        self.assertTrue(an.es_relevante("Anglo American halts Chile mine after river pollution"))
        self.assertTrue(an.es_relevante("Toxic spill turns Chile's Mapocho river green"))
        self.assertFalse(an.es_relevante("Anglo American shuts Australian coal mine"))

    def test_clasifica_lo_ya_guardado(self):
        vieja = {"id": "1", "titulo": "Querella por el derrame en el Mapocho", "medio": "Medio",
                 "url": "https://uno.example/x", "publicado": "2026-12-01T00:00:00Z"}
        (self.datos / "noticias.json").write_text(json.dumps({"noticias": [vieja]}), encoding="utf-8")
        an.actualizar([("x", "v")], self.datos, lambda url: b'<rss version="2.0"><channel/></rss>', AHORA)
        self.assertEqual(self.noticias()[0]["categorias"], ["legales"])

    def test_quita_sufijo_del_medio(self):
        self.correr([(None, "google")])
        self.assertEqual(self.noticias()[0]["titulo"],
                         "Ejemplo: derrame desde Los Bronces llega al río Mapocho")

    def test_conserva_historial_y_no_reescribe(self):
        self.correr([("Medio Uno", "medio")])
        antes = (self.datos / "noticias.json").stat().st_mtime_ns
        self.correr([("Medio Uno", "medio"), (None, "google")])
        self.assertEqual((self.datos / "noticias.json").stat().st_mtime_ns, antes)
        XML_VACIO = b'<rss version="2.0"><channel/></rss>'
        an.actualizar([("x", "v")], self.datos, lambda url: XML_VACIO, AHORA)
        self.assertEqual(len(self.noticias()), 2)

    def test_descarta_redes_sociales(self):
        xml = XML["google"].replace(b">Medio Uno</source>", b">Instagram</source>")
        self.assertEqual(an.leer_rss(xml), [])

    def test_descarta_titulares_que_son_slugs(self):
        slug = {"id": "1", "titulo": "querella-anglo-american-desastre-mapocho",
                "medio": "Medio", "url": "https://uno.example/x", "publicado": "2026-12-01T00:00:00Z"}
        self.assertEqual(an.combinar([slug], []), [])

    def test_una_fuente_caida(self):
        self.assertEqual(self.correr([("Otra", "no-existe"), ("Medio Uno", "medio")]), 0)
        self.assertEqual(len(self.noticias()), 2)
        estado = json.loads((self.datos / "estado.json").read_text())
        self.assertEqual(estado, {"revisado": "2026-12-01T12:00:00Z"})

    def test_todas_caidas_conserva_datos(self):
        self.correr([("Medio Uno", "medio")])
        (self.datos / "estado.json").unlink()
        antes = self.noticias()
        self.assertEqual(self.correr([("Otra", "no-existe")]), 1)
        self.assertEqual(self.noticias(), antes)
        self.assertFalse((self.datos / "estado.json").exists())

    def test_html_no_cuenta_como_lectura(self):
        self.assertEqual(
            an.actualizar([("x", "v")], self.datos, lambda url: b"<html/>", AHORA), 1)


if __name__ == "__main__":
    unittest.main()
