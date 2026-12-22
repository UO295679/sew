class Formulario {

    constructor() {

        this.puntuacion = 0;

        this.dureza = 0;
        this.descripcion = "";
        this.usuario = "";

        const boton = document.querySelector(
            'form button[type="submit"]'
        );

        boton.addEventListener("click", this.analizar.bind(this));

        // Solo "Sin hitos" es excluyente con el resto de hitos.
        // Los demás hitos se pueden combinar entre sí.
        const sinHitos = document.querySelector(
            'input[name="hitos"][value="sin_hitos"]'
        );

        const otrosHitos = document.querySelectorAll(
            'input[name="hitos"]:not([value="sin_hitos"])'
        );

        sinHitos.addEventListener("change", function () {

            if (this.checked) {
                otrosHitos.forEach(otro => {
                    otro.checked = false;
                });
            }

        });

        otrosHitos.forEach(otro => {

            otro.addEventListener("change", function () {

                if (this.checked) {
                    sinHitos.checked = false;
                }

            });

        });
    }

    analizar(event) {

        event.preventDefault();

        const form = event.target.closest("form");

        // Al interceptar el click y cancelar el envío, el navegador no
        // valida los campos "required"; se comprueba aquí de forma manual.
        if (!form.reportValidity()) {
            return;
        }

        this.puntuacion = 0;

        // Pregunta 1: número de etapa
        const numero = form.querySelector(
            'input[name="numero-etapa"]'
        ).value;

        if (Number(numero) === 21) {
            this.puntuacion++;
        }

        // Pregunta 2: fecha
        const fecha = form.querySelector(
            'input[name="fecha-etapa"]'
        ).value;

        if (fecha === "2026-09-13") {
            this.puntuacion++;
        }

        // Pregunta 3: salida
        const salida = form.querySelector(
            'select[name="salida"]'
        ).value;

        if (salida === "Carrefour Granada") {
            this.puntuacion++;
        }

        // Pregunta 4: llegada
        const llegada = form.querySelector(
            'select[name="llegada"]'
        ).value;

        if (llegada === "Granada") {
            this.puntuacion++;
        }

        // Pregunta 5: tipo de etapa
        const tipo = form.querySelector(
            'input[name="tipo-etapa"]:checked'
        );

        if (tipo && tipo.value === "llana") {
            this.puntuacion++;
        }

        // Pregunta 6: hitos (se pueden marcar varios)
        const hitosMarcados = Array.from(
            form.querySelectorAll('input[name="hitos"]:checked')
        ).map(hito => hito.value);

        const hitosCorrectos = ["sprint"];

        const aciertaHitos =
            hitosMarcados.length === hitosCorrectos.length &&
            hitosCorrectos.every(hito => hitosMarcados.includes(hito));

        if (aciertaHitos) {
            this.puntuacion++;
        }

        // Pregunta 7: dureza (no puntúa)
        this.dureza = form.querySelector(
            'input[name="dureza"]'
        ).value;

        // Pregunta 8: longitud
        const longitud = form.querySelector(
            'input[name="longitud"]'
        ).value;

        if (Number(longitud) === 112) {
            this.puntuacion++;
        }

        // Pregunta 9: desnivel
        const desnivel = form.querySelector(
            'input[name="desnivel"]'
        ).value;

        if (Number(desnivel) === 1217) {
            this.puntuacion++;
        }

        // Pregunta 10: descripción (no puntúa)
        this.descripcion = form.querySelector(
            'textarea[name="descripcion"]'
        ).value;

        // Nombre del participante
        this.usuario = form.querySelector(
            'input[name="usuario"]'
        ).value;

        this.calificar();
    }

    calificar() {

        // Eliminar el resultado de intentos anteriores
        const resultadoAnterior = document.querySelector(
            "p.calificacion"
        );

        if (resultadoAnterior) {
            resultadoAnterior.remove();
        }

        const parrafo = document.createElement("p");
        parrafo.classList.add("calificacion");

        parrafo.textContent =
            this.usuario + " has obtenido " +
            this.puntuacion +
            " puntos, la dureza que has asignado a la etapa es " +
            this.dureza +
            " y tu descripción " +
            this.descripcion;

        const form = document.querySelector("form");

        form.insertAdjacentElement("afterend", parrafo);
    }
}

const formulario = new Formulario();