declare module "virtual:component-demos" {
  const demos: Array<{
    category: string;
    name: string;
    load: () => Promise<{ default: import("vue").Component }>;
  }>;
  export default demos;
}
