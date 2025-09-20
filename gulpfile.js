const gulp = require("gulp");
const sass = require("gulp-sass")(require("sass"));
const nunjucksRender = require("gulp-nunjucks-render");
const data = require("gulp-data");
const del = require("del");
const browserSync = require("browser-sync").create();
const plumber = require("gulp-plumber");
const htmlmin = require("gulp-htmlmin");
const gulpIf = require("gulp-if");
const path = require("path");

const isProd = process.env.NODE_ENV === "production";

const paths = {
  src: "src",
  dist: "dist",
  templates: "src/templates/**/*.njk",
  pages: "src/templates/*.njk",
  styles: "src/assets/css/**/*.css",
  assets: "src/assets/**/*",
  data: "src/templates/data.json"
};

// --- Clean dist folder ---
function clean() {
  return del([paths.dist]);
}

// --- HTML (Nunjucks -> HTML) ---
function html() {
  // Always reload fresh data.json
  delete require.cache[require.resolve(path.resolve(paths.data))];

  return gulp
    .src(paths.pages)
    .pipe(plumber())
    .pipe(
      data(() => {
        const json = require(path.resolve(paths.data));
        // Inject currentYear into all templates
        return { ...json, currentYear: new Date().getFullYear() };
      })
    )
    .pipe(
      nunjucksRender({
        path: ["src/templates", "src/templates/partials"]
      })
    )
    .pipe(
      gulpIf(
        isProd,
        htmlmin({
          collapseWhitespace: true,
          removeComments: true,
          minifyCSS: true,
          minifyJS: true
        })
      )
    )
    .pipe(gulp.dest(paths.dist))
    .pipe(browserSync.stream());
}

// --- Copy CSS/Assets ---
function assets() {
  return gulp
    .src(paths.assets, { base: "src/assets" })
    .pipe(gulp.dest(path.join(paths.dist, "assets")))
    .pipe(browserSync.stream());
}

// --- Serve with BrowserSync ---
function serve() {
  browserSync.init({
    server: {
      baseDir: paths.dist
    },
    port: 3000,
    open: false
  });

  gulp.watch(paths.templates, html);
  gulp.watch(paths.styles, assets);
  gulp.watch(paths.data, html);
}

// --- Main tasks ---
const build = gulp.series(clean, gulp.parallel(html, assets));
const dev = gulp.series(build, serve);

exports.clean = clean;
exports.html = html;
exports.assets = assets;
exports.build = build;
exports.default = dev;
