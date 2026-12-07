import "server-only";
import sanitizeHtml from "sanitize-html";
import { AppError } from "@/lib/errors";
import { UPLOAD_LIMITS } from "./limits";

const TAGS = [
  "svg",
  "g",
  "defs",
  "symbol",
  "use",
  "title",
  "desc",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "text",
  "tspan",
  "clipPath",
  "mask",
  "linearGradient",
  "radialGradient",
  "stop",
];

// No `style`, no event handlers, no external references.
const ATTRIBUTES = [
  "xmlns",
  "viewBox",
  "preserveAspectRatio",
  "id",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "fx",
  "fy",
  "width",
  "height",
  "d",
  "points",
  "transform",
  "offset",
  "fill",
  "fill-rule",
  "fill-opacity",
  "stroke",
  "stroke-width",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-dasharray",
  "stroke-dashoffset",
  "stroke-miterlimit",
  "stroke-opacity",
  "opacity",
  "clip-path",
  "clip-rule",
  "clipPathUnits",
  "mask",
  "maskUnits",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "stop-color",
  "stop-opacity",
  "font-family",
  "font-size",
  "font-weight",
  "text-anchor",
  "dx",
  "dy",
];

const LOCAL_FRAGMENT = /^#[A-Za-z_][\w.:-]*$/;
const LOCAL_URL_ONLY = /^\s*url\(\s*#[A-Za-z_][\w.:-]*\s*\)\s*$/i;

/** Allow-list sanitiser for imported SVG. Anything not listed is removed. */
export function sanitizeSvg(input: string): string {
  if (Buffer.byteLength(input) > UPLOAD_LIMITS.assetFileBytes) {
    throw new AppError("payload_too_large", "SVG is too large");
  }
  if (/<!ENTITY/i.test(input)) {
    throw new AppError("unsafe_content", "SVG declares XML entities");
  }
  const output = sanitizeHtml(input, {
    allowedTags: TAGS,
    allowedAttributes: { "*": ATTRIBUTES, use: [...ATTRIBUTES, "href", "xlink:href"] },
    allowedSchemes: [],
    allowProtocolRelative: false,
    nonTextTags: ["script", "style", "foreignObject", "foreignobject"],
    parser: { xmlMode: true, lowerCaseTags: false, lowerCaseAttributeNames: false },
    transformTags: {
      "*": (tagName, attribs) => ({
        tagName,
        attribs: Object.fromEntries(
          Object.entries(attribs).filter(([name, value]) => {
            if (name === "href" || name === "xlink:href") return LOCAL_FRAGMENT.test(value);
            // CSS escapes could disguise url(), and url() may only point inside the document.
            if (value.includes("\\")) return false;
            return !/url\s*\(/i.test(value) || LOCAL_URL_ONLY.test(value);
          }),
        ),
      }),
    },
  }).trim();

  if (!output.startsWith("<svg")) throw new AppError("unsafe_content", "Not an SVG document");
  return output;
}
