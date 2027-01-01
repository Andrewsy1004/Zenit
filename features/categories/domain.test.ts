import { describe, expect, it } from "vitest";

import { countByGroup, listCategories, parseCategoryType } from "./domain";
import type { CategoryDTO } from "./types";

const category = (id: string, over: Partial<CategoryDTO> = {}): CategoryDTO => ({
  id,
  name: id,
  type: "EXPENSE",
  color: "#64748b",
  icon: null,
  archived: false,
  groupId: null,
  groupName: null,
  ...over,
});

const all = [
  category("salary", { type: "INCOME", groupId: "work" }),
  category("old", { archived: true, groupId: "home" }),
  category("food"),
  category("water", { groupId: "home" }),
];

describe("categorías", () => {
  it("valida el tipo de la URL", () => {
    expect(parseCategoryType("INCOME")).toBe("INCOME");
    expect(parseCategoryType(["EXPENSE", "INCOME"])).toBe("EXPENSE");
    expect(parseCategoryType("nope")).toBeNull();
    expect(parseCategoryType(undefined)).toBeNull();
  });

  it("filtra por tipo y deja las archivadas al final", () => {
    expect(listCategories(all, null).map((c) => c.id)).toEqual(["salary", "food", "water", "old"]);
    expect(listCategories(all, "EXPENSE").map((c) => c.id)).toEqual(["food", "water", "old"]);
  });

  it("cuenta categorías por grupo", () => {
    expect(Object.fromEntries(countByGroup(all))).toEqual({ work: 1, home: 2 });
  });
});
