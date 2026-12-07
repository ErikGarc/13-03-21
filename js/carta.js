
import { auth } from "./firebase-config.js";
import { crearClienteSupabase } from "./supabase-config.js";

import {
    onAuthStateChanged
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-auth.js";

import {
    getFirestore,
    doc,
    getDoc
} from "https://www.gstatic.com/firebasejs/12.4.0/firebase-firestore.js";


const db = getFirestore();
const supabase = crearClienteSupabase(auth);


// =====================================
// ELEMENTOS HTML
// =====================================

const fechaCarta = document.getElementById("fechaCarta");
const tituloCarta = document.getElementById("tituloCarta");
const contenidoCarta = document.getElementById("contenidoCarta");
const firmaCarta = document.getElementById("firmaCarta");

const imagenesCarta = document.querySelectorAll(
    ".galeria-cumple .foto-cumple img"
);

const seccionMusica = document.getElementById("seccionMusica");
const audioCarta = document.getElementById("audioCarta");
const tituloCancion = document.getElementById("tituloCancion");
const artistaCancion = document.getElementById("artistaCancion");


// =====================================
// OBTENER ID DE LA CARTA
// =====================================

const parametros = new URLSearchParams(window.location.search);
const idCarta = parametros.get("carta");


// =====================================
// FORMATEAR FECHA
// =====================================

function formatearFecha(fecha) {

    if (!fecha) return "";

    const fechaReal = fecha.toDate
        ? fecha.toDate()
        : new Date(fecha);

    return fechaReal.toLocaleDateString("es-MX", {
        day: "numeric",
        month: "long",
        year: "numeric"
    });
}


// =====================================
// DESCARGAR FOTOGRAFÍA DE SUPABASE
// =====================================

async function descargarFotoCarta(rutaFoto) {

    const { data, error } = await supabase.storage
        .from("fotos-cartas")
        .download(rutaFoto);

    if (error) {
        console.error("Error descargando fotografía:", error);
        return null;
    }

    return URL.createObjectURL(data);
}


// =====================================
// MOSTRAR FOTOGRAFÍAS
// =====================================

async function cargarFotografias(carta) {

    const fotos = Array.isArray(carta.fotos)
        ? carta.fotos
        : [];

    for (let i = 0; i < imagenesCarta.length; i++) {

        const imagen = imagenesCarta[i];
        const figura = imagen.closest("figure");

        if (!fotos[i]) {
            figura.hidden = true;
            continue;
        }

        const urlFoto = await descargarFotoCarta(fotos[i]);

        if (urlFoto) {
            imagen.src = urlFoto;
            figura.hidden = false;
        } else {
            figura.hidden = true;
        }
    }
}


// =====================================
// MOSTRAR MÚSICA
// =====================================

function cargarMusica(carta) {

    if (!carta.musica) {
        seccionMusica.hidden = true;
        return;
    }

    audioCarta.src = carta.musica;

    tituloCancion.textContent =
        carta.tituloCancion || "Nuestra canción";

    artistaCancion.textContent =
        carta.artistaCancion || "";

    seccionMusica.hidden = false;
}


// =====================================
// CARGAR CARTA DESDE FIREBASE
// =====================================

async function cargarCarta() {

    if (!idCarta) {
        contenidoCarta.textContent =
            "No se encontró el identificador de la carta.";
        return;
    }

    try {

        contenidoCarta.textContent = "Cargando nuestra carta...";

        const referenciaCarta = doc(db, "cartas", idCarta);
        const resultado = await getDoc(referenciaCarta);

        if (!resultado.exists()) {
            contenidoCarta.textContent =
                "No encontramos esta carta.";
            return;
        }

        const carta = resultado.data();

        // Comprobar que esté publicada
        if (!carta.publicada) {
            contenidoCarta.textContent =
                "Esta carta todavía no está publicada.";
            return;
        }

        // Comprobar fecha de publicación
        if (
            carta.fechaPublicacion &&
            carta.fechaPublicacion.toDate() > new Date()
        ) {
            contenidoCarta.textContent =
                "Esta carta todavía no está disponible.";
            return;
        }

        // Título, fecha y contenido
        tituloCarta.textContent =
            carta.titulo || "Una carta para ti ❤️";

        fechaCarta.textContent =
            formatearFecha(carta.fechaPublicacion);

        contenidoCarta.textContent =
            carta.contenido || "";

        firmaCarta.textContent =
            carta.firma || "Tu persona especial ♡";

        // Plantilla de la carta
        document.querySelector(".papel-cumple")
            .classList.toggle(
                "modo-corazones",
                carta.plantilla === "corazones"
            );

        // Fotografías y música
        await cargarFotografias(carta);

        cargarMusica(carta);

    } catch (error) {

        console.error("Error cargando la carta:", error);

        contenidoCarta.textContent =
            "Ocurrió un error al cargar nuestra carta.";
    }
}


// =====================================
// ESPERAR AUTENTICACIÓN DE FIREBASE
// =====================================

onAuthStateChanged(auth, async (usuario) => {

    if (!usuario) {
        contenidoCarta.textContent =
            "Necesitas iniciar sesión para ver esta carta.";
        return;
    }

    await cargarCarta();

});
