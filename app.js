
emailjs.init("t22hw8TiRTk_zm9u5");

const SERVICE_ID = "service_xu2pglu";
const TEMPLATE_ID = "template_p8jxhn7";


const SEGMENTACION = {
    "Servicios Públicos": {
        departamento: "SIMAS / Obras Públicas",
        correo: "reporteparras@gmail.com"
    },
    "Alumbrado": {
        departamento: "Alumbrado Público",
        correo: "reporteparras@gmail.com"
    },
    "Seguridad": {
        departamento: "Seguridad Pública Municipal",
        correo: "reporteparras@gmail.com"
    },
    "Corrupción": {
        departamento: "Contraloría Municipal",
        correo: "reporteparras@gmail.com"
    },
    "Otros": {
        departamento: "Atención Ciudadana General",
        correo: "reporteparras@gmail.com"
    }
};


let captchaActual = "";
function generarCaptcha() {
    const caracteres = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
    captchaActual = Array.from({ length: 5 }, () =>
        caracteres.charAt(Math.floor(Math.random() * caracteres.length))
    ).join("");
    document.getElementById("captcha-codigo").textContent = captchaActual;
}


function generarFolio(categoria) {
    const prefijo = categoria.substring(0, 3).toUpperCase();
    const aleatorio = Math.floor(1000 + Math.random() * 9000);
    return `SMART-${prefijo}-${aleatorio}`;
}

document.addEventListener("DOMContentLoaded", () => {
    generarCaptcha();

    const form = document.getElementById("form-denuncia");
    const btnEnviar = document.getElementById("btn-enviar");
    const cajaEstado = document.getElementById("mensaje-estado");

    
    const btnMapa = document.getElementById("btn-toggle-mapa");
    const contenedorMapa = document.getElementById("contenedor-mapa");
    const textoCoords = document.getElementById("coordenadas-texto");
    const inputUbicacion = document.getElementById("ubicacion");

    let mapa = null;
    let marcador = null;

    if (btnMapa && contenedorMapa && typeof L !== "undefined") {
        btnMapa.addEventListener("click", () => {
            const estaOculto = contenedorMapa.style.display === "none";
            contenedorMapa.style.display = estaOculto ? "block" : "none";
            btnMapa.textContent = estaOculto ? "Ocultar mapa" : "Seleccionar ubicación en el mapa";

            if (estaOculto && !mapa) {
                mapa = L.map("mapa-incidente").setView([25.4426, -102.1783], 14);
                L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
                    attribution: "&copy; OpenStreetMap"
                }).addTo(mapa);

                mapa.on("click", async (evento) => {
                    const { lat, lng } = evento.latlng;
                    const latFixed = lat.toFixed(6);
                    const lngFixed = lng.toFixed(6);

                    if (!marcador) {
                        marcador = L.marker([lat, lng]).addTo(mapa);
                    } else {
                        marcador.setLatLng([lat, lng]);
                    }

                    if (textoCoords) {
                        textoCoords.textContent = `Buscando calle cerca de ${latFixed}, ${lngFixed}...`;
                    }
                    if (inputUbicacion) {
                        inputUbicacion.value = `Mapa (${latFixed}, ${lngFixed})`;
                    }

                    try {
                        const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1&accept-language=es`;
                        const resp = await fetch(url, {
                            headers: { "Accept": "application/json" }
                        });

                        if (!resp.ok) {
                            throw new Error("No se pudo consultar la dirección");
                        }

                        const datos = await resp.json();
                        const addr = datos.address || {};

                        const calle = addr.road || addr.pedestrian || addr.footway || addr.street || "";
                        const numero = addr.house_number ? ` #${addr.house_number}` : "";
                        const colonia = addr.neighbourhood || addr.suburb || addr.quarter || "";
                        const ciudad = addr.city || addr.town || addr.village || addr.municipality || "";

                        const partesCalle = [
                            calle ? `${calle}${numero}` : "",
                            colonia,
                            ciudad
                        ].filter(Boolean);

                        const resumenDireccion = partesCalle.length > 0
                            ? partesCalle.join(", ")
                            : (datos.display_name || "");

                        if (resumenDireccion) {
                            if (textoCoords) {
                                textoCoords.textContent = `${resumenDireccion} (${latFixed}, ${lngFixed})`;
                            }
                            if (inputUbicacion) {
                                inputUbicacion.value = `${resumenDireccion} — Coordenadas: ${latFixed}, ${lngFixed}`;
                            }
                        } else if (textoCoords) {
                            textoCoords.textContent = `Punto seleccionado sin nombre de calle: ${latFixed}, ${lngFixed}`;
                        }
                    } catch {
                        if (textoCoords) {
                            textoCoords.textContent = `Coordenadas seleccionadas: ${latFixed}, ${lngFixed} (sin conexión a geocodificador)`;
                        }
                    }
                });
            }

            if (estaOculto && mapa) {
                setTimeout(() => mapa.invalidateSize(), 100);
            }
        });
    }

    form.addEventListener("submit", async (e) => {
        e.preventDefault();

        const captchaUsuario = document.getElementById("captcha-input").value.trim();
        if (captchaUsuario !== captchaActual) {
            mostrarMensaje("El código captcha es incorrecto. Inténtalo de nuevo.", false);
            generarCaptcha();
            return;
        }

        const categoria = document.getElementById("categoria").value;
        const ubicacion = document.getElementById("ubicacion").value.trim();
        const descripcion = document.getElementById("descripcion").value.trim();
        const fecha = document.getElementById("fecha").value;

        const destino = SEGMENTACION[categoria] || SEGMENTACION["Otros"];
        const folio = generarFolio(categoria);

        const parametrosCorreo = {
            folio: folio,
            categoria: categoria,
            departamento: destino.departamento,
            correo_destino: destino.correo,
            ubicacion: ubicacion,
            descripcion: descripcion,
            fecha: fecha
        };

        btnEnviar.disabled = true;
        btnEnviar.textContent = "ENVIANDO REPORTE...";

        try {
            if (typeof emailjs === "undefined") {
                throw new Error("No se cargó la librería de EmailJS. Revisa tu conexión o desactiva bloqueadores de anuncios.");
            }

            
            const respuestaDb = await fetch("guardar_denuncia.php", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(parametrosCorreo)
            });

            const textoDb = await respuestaDb.text();
            let resultadoDb;
            try {
                resultadoDb = JSON.parse(textoDb);
            } catch {
                throw new Error("Respuesta inválida de guardar_denuncia.php: " + textoDb);
            }

            if (!respuestaDb.ok || !resultadoDb.ok) {
                throw new Error(resultadoDb.error || "No se pudo guardar en la base de datos.");
            }

            
            await emailjs.send(SERVICE_ID, TEMPLATE_ID, parametrosCorreo);

            mostrarMensaje(
                `Reporte registrado en BD y enviado a ${destino.departamento}. Guarda tu folio de seguimiento: ${folio}`,
                true
            );
            form.reset();
            if (marcador && mapa) {
                mapa.removeLayer(marcador);
                marcador = null;
            }
            if (textoCoords) {
                textoCoords.textContent = "Haz clic en el mapa para colocar el marcador.";
            }
            generarCaptcha();
        } catch (error) {
            const motivo = error?.text || error?.message || JSON.stringify(error);
            mostrarMensaje(`Motivo real del fallo: ${motivo}`, false);
        } finally {
            btnEnviar.disabled = false;
            btnEnviar.textContent = "ENVIAR DENUNCIA ANÓNIMA";
        }
    });

    function mostrarMensaje(texto, exito) {
        cajaEstado.style.display = "block";
        cajaEstado.style.backgroundColor = exito ? "#d4edda" : "#f8d7da";
        cajaEstado.style.color = exito ? "#155724" : "#721c24";
        cajaEstado.style.border = exito ? "1px solid #c3e6cb" : "1px solid #f5c6cb";
        cajaEstado.textContent = texto;
    }
});
