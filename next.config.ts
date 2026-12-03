const nextConfig = {
  output: "standalone",
  // Include catalog metadata in the initial head for agents that only parse HTML.
  htmlLimitedBots: /.*/,
  async rewrites() {
    // Relative destinations keep the browser-facing host on the request.
    const has = [{ type: "header" as const, key: "x-mornlark-format", value: "markdown" }];
    return {
      beforeFiles: [
        { source: "/", destination: "/markdown", has },
        { source: "/products/:id", destination: "/markdown/products/:id", has },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
};

export default nextConfig;
