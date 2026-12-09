class Noticias {

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
    }

    buscar() {
        this.seccion = document.createElement("section");

        let titulo = document.createElement("h3");
        titulo.textContent = "Noticias";
        this.seccion.appendChild(titulo);

        document.querySelector("main").appendChild(this.seccion);

        let apiKey = "0yiS8E1F4JJhpIUpubRbBvxa1L7ZSWRQnVrz4l3y";

        let parametros = new URLSearchParams();
        parametros.set("api_token", apiKey);
        parametros.set("search", this.busqueda);
        parametros.set("language", "es,en");
        parametros.set("limit", "10");

        fetch(this.url + "?" + parametros.toString())
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error("Error en la petición: " + respuesta.status);
                }
                return respuesta.json();
            })
            .then(datos => {
                this.procesarInformacion(datos);
            })
            .catch(error => {
                console.error("Error al obtener las noticias:", error);
            });
    }

    procesarInformacion(datos) {

        let noticias = datos.data;

        if (!noticias || noticias.length === 0) {
            console.log("No se han encontrado noticias.");
            return;
        }

        this.mostrarNoticias(noticias);
    }

    mostrarNoticias(noticias) {

        noticias.forEach(noticia => {

            // Titular
            let titular = document.createElement("h4");
            titular.textContent = noticia.title;

            // Primer párrafo: entradilla
            let entradilla = document.createElement("p");
            entradilla.textContent = noticia.description ||
                "No hay descripción disponible.";

            // Segundo párrafo: enlace a la fuente
            let parrafoEnlace = document.createElement("p");

            let enlace = document.createElement("a");
            enlace.textContent = "Leer noticia completa";
            enlace.href = noticia.url;
            enlace.target = "_blank";
            enlace.rel = "noopener noreferrer";

            parrafoEnlace.appendChild(enlace);

            this.seccion.appendChild(titular);
            this.seccion.appendChild(entradilla);
            this.seccion.appendChild(parrafoEnlace);
        });
    }
}

let noticias = new Noticias(
    '"Vuelta Ciclista a España 2026" | "Team Picnic-PostNL"'
);

noticias.buscar();