// API pública client-safe de la feature. Las queries (server-only) están en ./server.
export { CategoryForm, CategoryList, GroupForm, GroupRow } from "./components";
export {
  createCategory,
  createGroup,
  deleteCategory,
  deleteGroup,
  reassignCategoryTransactions,
  setCategoryArchived,
  updateCategory,
  updateGroup,
} from "./actions";
export { CATEGORY_PAGE_SIZE, countByGroup, listCategories, parseCategoryType } from "./domain";
export { categorySchemas } from "./schemas";
export type { CategoryInput, GroupInput } from "./schemas";
export type { CategoryDTO, CategoryGroupDTO } from "./types";
