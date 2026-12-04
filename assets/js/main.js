(function () {
  var visor = document.querySelector(".visor");
  if (visor && visor.showModal) {
    var foto = visor.querySelector("img");
    document.addEventListener("click", function (e) {
      var enlace = e.target.closest("[data-ampliar]");
      if (!enlace) return;
      e.preventDefault();
      foto.src = enlace.href;
      foto.alt = (enlace.querySelector("img") || {}).alt || "";
      visor.showModal();
    });
    visor.addEventListener("click", function (e) { if (e.target === visor) visor.close(); });
  }

  var parametros = new URLSearchParams(location.search);
  var producto = parametros.get("producto");
  var campo = document.querySelector('.formulario [name="producto"]');
  if (producto && campo) campo.value = producto;

  var color = parametros.get("color");
  if (color) {
    var buscado = color.trim().toLowerCase();
    var radios = document.querySelectorAll('.formulario input[type="radio"][name="color"]');
    var elegido = Array.prototype.find.call(radios, function (r) { return r.value.toLowerCase() === buscado; });
    var otro = document.querySelector('.formulario [name="otro_color"]');
    if (elegido) elegido.checked = true;
    else if (otro) otro.value = color;
  }
})();
