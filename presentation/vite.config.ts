  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "src"),
    },
  },
  // GitHub Pages публикует сайт из подпапки presentation/ репозитория urfu-hackathon.
  base: "/urfu-hackathon/presentation/",
});