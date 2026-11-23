import resolveMediaRoot from "./resolveMediaRoot";

const mediaRoot = resolveMediaRoot(process.env.mediaRoot, process.getuid?.());

export default mediaRoot;
