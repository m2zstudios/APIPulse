export const createRequestTimer = () => {
  const start = performance.now();
  return () => Math.round(performance.now() - start);
};
