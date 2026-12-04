import type { ActionId } from "./defaultKeymap";

import defaultKeymap from "./defaultKeymap";

const isActionId = (key: string): key is ActionId => {
  return Object.hasOwn(defaultKeymap, key);
};

const actionIds: readonly ActionId[] = Object.keys(defaultKeymap).filter(
  isActionId,
);

export default actionIds;
