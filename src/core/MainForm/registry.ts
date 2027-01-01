import type {
  MainFormCategory,
  MainFormFormData,
  MainFormRegistrationHandle,
  MainFormSection,
} from "./types.ts";

export const MAIN_FORM_CATEGORY_ORDER: ReadonlyArray<{
  key: MainFormCategory;
  label: string;
}> = [
  { key: "general", label: "General" },
  { key: "tools", label: "Tools" },
  { key: "admin", label: "Admin" },
];

/**
 * MainForm 登録簿（UI 実装に依存しない pure / stable 互換層）。
 */
export class MainFormRegistry {
  readonly forms: Set<MainFormFormData> = new Set();

  register(mainFormFormData: MainFormFormData): MainFormRegistrationHandle {
    this.forms.add(mainFormFormData);
    return {
      unregister: () => {
        this.forms.delete(mainFormFormData);
      },
      disable: () => {
        mainFormFormData.active = false;
      },
      enable: () => {
        mainFormFormData.active = true;
      },
    };
  }

  getSectionsForPermission(permissionLevel: number): MainFormSection[] {
    const grouped = new Map<MainFormCategory, MainFormFormData[]>([
      ["general", []],
      ["tools", []],
      ["admin", []],
    ]);

    for (const formData of this.forms) {
      if (permissionLevel < formData.requiredPermissionLevel) continue;
      const category: MainFormCategory = formData.category ?? "general";
      grouped.get(category)?.push(formData);
    }

    const sections: MainFormSection[] = [];
    for (const { key, label } of MAIN_FORM_CATEGORY_ORDER) {
      const items = grouped.get(key) ?? [];
      if (items.length === 0) continue;

      items.sort(
        (a, b) =>
          (a.order ?? 100) - (b.order ?? 100) || a.title.localeCompare(b.title),
      );

      sections.push({ key, label, items });
    }

    return sections;
  }
}
