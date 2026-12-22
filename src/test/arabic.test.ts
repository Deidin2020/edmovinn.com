import { it, expect } from "vitest";
import en from "../locales/en.json";
import { translate, inventoryText, formatMoney } from "../lib/localization";
it("translates every interface key and keeps dynamic placeholders", () => {
  function visit(o: object, base = "") {
    for (const [key, value] of Object.entries(o)) {
      const path = base + key;
      if (typeof value === "object") visit(value, path + ".");
      else {
        const ar = translate("ar", path);
        expect(ar, path).not.toBe(path);
        expect(ar.match(/\{\w+\}/g) ?? [], path).toEqual(value.match(/\{\w+\}/g) ?? []);
      }
    }
  }
  visit(en);
});
it("preserves offer numbers and unknown inventory names", () => {
  expect(inventoryText("ar", "Triple Room 6000")).toBe("غرفة ثلاثية 6000");
  expect(inventoryText("ar", "Dorm 98")).toBe("Dorm 98");
  expect(inventoryText("en", "Triple Room")).toBe("Triple Room");
  expect(formatMoney(57, "ar", "TRY", null, "TRY", true)).toContain("٥٧");
});
