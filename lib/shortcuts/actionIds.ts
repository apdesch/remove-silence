import defaultKeymap from "./defaultKeymap";

type ActionId = keyof typeof defaultKeymap;

const actionIds = Object.keys(defaultKeymap) as readonly ActionId[];

export type { ActionId };
export default actionIds;
