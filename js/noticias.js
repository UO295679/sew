class Noticias {

    constructor(busqueda) {
        this.busqueda = busqueda;
        this.url = "https://api.thenewsapi.com/v1/news/all";
    }

    // Buscar noticias utilizando TheNewsAPI
    buscar() {

        // Reservar el sitio de las noticias (después del carrusel)
        this.seccion = document.createElement("section");
        document.querySelector("main").appendChild(this.seccion);

        let apiKey = "0yiS8E1F4JJhpIUpubRbBvxa1L7ZSWRQnVrz4l3y";

        // Parámetros de la petición
        let parametros = new URLSearchParams();

        parametros.set("api_token", apiKey);
        parametros.set("search", this.busqueda);
        parametros.set("language", "es,en");
        parametros.set("limit", "10");

        // Realizar la petición utilizando fetch()
        fetch(this.url + "?" + parametros.toString())
            .then(respuesta => {
                if (!respuesta.ok) {
                    throw new Error("Error en la petición: " +
                        respuesta.status);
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

    // Procesar la información del objeto JSON
    procesarInformacion(datos) {

        let noticias = datos.data;

        if (!noticias || noticias.length === 0) {
            console.log("No se han encontrado noticias.");
            return;
        }

        this.mostrarNoticias(noticias);
    }

    // Mostrar las noticias en el documento HTML
    mostrarNoticias(noticias) {

        let titulo = document.createElement("h2");
        titulo.textContent = "Noticias";

        this.seccion.appendChild(titulo);

        noticias.forEach(noticia => {

            let articulo = document.createElement("article");

            let titular = document.createElement("h3");
            titular.textContent = noticia.title;

            let entradilla = document.createElement("p");
            entradilla.textContent = noticia.description ||
                "No hay descripción disponible.";

            let enlace = document.createElement("a");
            enlace.textContent = "Leer noticia completa";
            enlace.href = noticia.url;
            enlace.target = "_blank";
            enlace.rel = "noopener noreferrer";

            articulo.appendChild(titular);
            articulo.appendChild(entradilla);
            articulo.appendChild(enlace);

            this.seccion.appendChild(articulo);
        });

        document.querySelector("main").appendChild(seccion);
    }
}

let noticias = new Noticias(
    '"Vuelta Ciclista a España 2026" | "Team Picnic-PostNL"'
);

noticias.buscar();