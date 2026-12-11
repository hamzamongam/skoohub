import type { NextConfig } from "next";

const nextConfig: NextConfig = {
	// Self-contained server bundle for the Docker image (.next/standalone).
	output: "standalone",
	// Same rendering model as next-example: static shell + streamed dynamic parts.
	cacheComponents: true,
	partialPrefetching: true,
	// Kept from the Vite setup (babel-plugin-react-compiler).
	reactCompiler: true,
};

export default nextConfig;
