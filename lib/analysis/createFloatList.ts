type FloatList = Readonly<{
  push: (value: number) => void;
  toArray: () => Float32Array<ArrayBuffer>;
}>;

// A Float32Array that grows by doubling, so values streamed in one at a
// time cost four bytes each rather than a JavaScript number's eight or more.
const createFloatList = (): FloatList => {
  let values = new Float32Array(1024);
  let length = 0;
  const push = (value: number) => {
    if (length === values.length) {
      const grown = new Float32Array(values.length * 2);
      grown.set(values);
      values = grown;
    }
    values[length] = value;
    length += 1;
  };
  return { push, toArray: () => values.slice(0, length) };
};

export default createFloatList;
