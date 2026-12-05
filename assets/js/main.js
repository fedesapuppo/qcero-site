(function () {
  var visor = document.querySelector(".visor");
  if (visor && visor.showModal) {
    var foto = document.createElement("img");
    foto.alt = "";
    visor.appendChild(foto);
    document.addEventListener("click", function (e) {
      var enlace = e.target.closest("[data-ampliar]");
      if (!enlace) return;
      e.preventDefault();
      var mini = enlace.querySelector("img");
      var grande = enlace.href;
      foto.alt = mini ? mini.alt : "";
      foto.src = mini && mini.complete ? mini.currentSrc || mini.src : grande;
      if (foto.src !== grande) {
        var carga = new Image();
        carga.onload = function () { if (visor.open && visor.dataset.foto === grande) foto.src = grande; };
        carga.src = grande;
      }
      visor.dataset.foto = grande;
      visor.showModal();
    });
    visor.addEventListener("click", function (e) { if (e.target === visor) visor.close(); });
  }

  var menu = document.querySelector(".nav-movil");
  if (menu) {
    document.addEventListener("keydown", function (e) {
      if (e.key !== "Escape" || !menu.open) return;
      menu.open = false;
      menu.querySelector("summary").focus();
    });
  }

  var parametros = new URLSearchParams(location.search);
  var producto = parametros.get("producto");
  var campo = document.querySelector('.formulario [name="Producto"]');
  if (producto && campo) campo.value = producto;

  var color = parametros.get("color");
  if (color) {
    var buscado = color.trim().toLowerCase();
    var radios = document.querySelectorAll('.formulario input[type="radio"][name="Color"]');
    var elegido = Array.prototype.find.call(radios, function (r) { return r.value.toLowerCase() === buscado; });
    var otro = document.querySelector('.formulario [name="Color-alternativo"]');
    if (elegido) elegido.checked = true;
    else if (otro) otro.value = color;
  }

  var presupuesto = document.querySelector(".form-presupuesto");
  if (presupuesto) {
    var vacio = function (c) {
      if (c.type === "file") return c.files.length === 0;
      if (c.type === "radio") return !presupuesto.querySelector('[name="' + c.name + '"]:checked');
      return c.value.trim() === "";
    };

    presupuesto.addEventListener("submit", function () {
      var asunto = presupuesto.querySelector('[name="_subject"]');
      var nombre = presupuesto.querySelector('[name="Nombre"]').value.trim();
      var zona = presupuesto.querySelector('[name="Zona"]').value.trim();
      if (asunto) asunto.value = "Pedido de presupuesto: " + nombre + ", " + zona;

      var apagados = [];
      Array.prototype.forEach.call(presupuesto.elements, function (c) {
        if (!c.name || c.name.charAt(0) === "_" || c.disabled || !vacio(c)) return;
        c.disabled = true;
        apagados.push(c);
      });

      setTimeout(function () {
        apagados.forEach(function (c) { c.disabled = false; });
      }, 0);
    });

    window.addEventListener("pageshow", function () {
      Array.prototype.forEach.call(presupuesto.elements, function (c) { c.disabled = false; });
    });
  }
})();

