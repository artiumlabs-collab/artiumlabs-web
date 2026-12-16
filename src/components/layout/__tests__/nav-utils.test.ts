import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { NAV_ITEMS } from "../nav-items";
import { extractHomeAnchorId, isActiveRoute } from "../nav-utils";

describe("nav-utils — isActiveRoute puro y extracción de anclas", () => {
  it("extrae el id de ancla únicamente para rutas /#id válidas", () => {
    assert.equal(extractHomeAnchorId("/#pilar-arte"), "pilar-arte");
    assert.equal(extractHomeAnchorId("/#pilar-academy"), "pilar-academy");
    assert.equal(extractHomeAnchorId("/#"), null);
    assert.equal(extractHomeAnchorId("/arte"), null);
    assert.equal(extractHomeAnchorId("#pilar-arte"), null);
  });

  it("en el Hero (pathname === '/', activeSection === '') ningún pilar queda activo", () => {
    for (const item of NAV_ITEMS) {
      assert.equal(
        isActiveRoute(item.href, "/", ""),
        false,
        `${item.label} no debe quedar activo cuando el usuario está en el Hero`,
      );
    }
  });

  it("cuando una sala es visible (activeSection === 'pilar-academy'), marca solo /#pilar-academy", () => {
    const activeIds = NAV_ITEMS.filter((item) =>
      isActiveRoute(item.href, "/", "pilar-academy"),
    ).map((item) => item.id);

    assert.deepEqual(activeIds, ["academy"]);
    assert.equal(isActiveRoute("/#pilar-academy", "/", "pilar-academy"), true);
    assert.equal(isActiveRoute("/#pilar-arte", "/", "pilar-academy"), false);
    assert.equal(isActiveRoute("/#pilar-empresas", "/", "pilar-academy"), false);
    assert.equal(
      isActiveRoute("/#pilar-productos", "/", "pilar-academy"),
      false,
    );
  });

  it("al volver al inicio (activeSection vuelve a ''), limpia el estado activo", () => {
    assert.equal(isActiveRoute("/#pilar-academy", "/", "pilar-academy"), true);
    assert.equal(isActiveRoute("/#pilar-academy", "/", ""), false);

    const activeAfterReturn = NAV_ITEMS.filter((item) =>
      isActiveRoute(item.href, "/", ""),
    );
    assert.equal(activeAfterReturn.length, 0);
  });

  it("en rutas distintas de '/', evalúa por pathname sin falsos positivos", () => {
    // Anclas de portada nunca se activan fuera de "/"
    assert.equal(
      isActiveRoute("/#pilar-academy", "/academy", "pilar-academy"),
      false,
    );
    assert.equal(
      isActiveRoute("/#pilar-arte", "/no-existe", "pilar-arte"),
      false,
    );

    // Rutas de segmento futuro: coincidencia exacta o subruta, nunca prefijo parcial
    assert.equal(isActiveRoute("/arte", "/arte", ""), true);
    assert.equal(isActiveRoute("/arte", "/arte/obra-1", ""), true);
    assert.equal(isActiveRoute("/arte", "/artesanias", ""), false);
    assert.equal(isActiveRoute("/empresas", "/productos", ""), false);
    assert.equal(isActiveRoute("/academy", "/", ""), false);
  });
});
