export default {
  base: "./",
  build: {
    rolldownOptions: {
      onLog(level, log, fn) {
        if (log.code !== "MODULE_LEVEL_DIRECTIVE") fn(level, log);
      },
    },
    commonjsOptions: { include: [/core\.cjs/, /node_modules/] },
    chunkSizeWarningLimit: 1250,
  },
};
