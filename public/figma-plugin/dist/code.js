(function() {

// \0@oxc-project+runtime@0.160.0/helpers/esm/typeof.js
	function _typeof(o) {
		"@babel/helpers - typeof";
		return _typeof = "function" == typeof Symbol && "symbol" == typeof Symbol.iterator ? function(o) {
			return typeof o;
		} : function(o) {
			return o && "function" == typeof Symbol && o.constructor === Symbol && o !== Symbol.prototype ? "symbol" : typeof o;
		}, _typeof(o);
	}

// \0@oxc-project+runtime@0.160.0/helpers/esm/toPrimitive.js
	function toPrimitive(t, e) {
		if ("object" != _typeof(t) || !t) return t;
		var r;
		if ("undefined" != typeof Symbol && void 0 !== (r = t[Symbol.toPrimitive])) {
			var i = r.call(t, e || "default");
			if ("object" != _typeof(i)) return i;
			throw new TypeError("@@toPrimitive must return a primitive value.");
		}
		return ("string" === e ? String : Number)(t);
	}

// \0@oxc-project+runtime@0.160.0/helpers/esm/toPropertyKey.js
	function toPropertyKey(t) {
		var i = toPrimitive(t, "string");
		return "symbol" == _typeof(i) ? i : i + "";
	}

// \0@oxc-project+runtime@0.160.0/helpers/esm/defineProperty.js
	function _defineProperty(e, r, t) {
		return (r = toPropertyKey(r)) in e ? Object.defineProperty(e, r, {
			value: t,
			enumerable: !0,
			configurable: !0,
			writable: !0
		}) : e[r] = t, e;
	}

// \0@oxc-project+runtime@0.160.0/helpers/esm/objectSpread2.js
	function ownKeys(e, r) {
		var t = Object.keys(e);
		if (Object.getOwnPropertySymbols) {
			var o = Object.getOwnPropertySymbols(e);
			r && (o = o.filter(function(r) {
				return Object.getOwnPropertyDescriptor(e, r).enumerable;
			})), t.push.apply(t, o);
		}
		return t;
	}
	function _objectSpread2(e) {
		for (var r = 1; r < arguments.length; r++) {
			var t = null != arguments[r] ? arguments[r] : {};
			r % 2 ? ownKeys(Object(t), !0).forEach(function(r) {
				_defineProperty(e, r, t[r]);
			}) : Object.getOwnPropertyDescriptors ? Object.defineProperties(e, Object.getOwnPropertyDescriptors(t)) : ownKeys(Object(t)).forEach(function(r) {
				Object.defineProperty(e, r, Object.getOwnPropertyDescriptor(t, r));
			});
		}
		return e;
	}

// figma-plugin/src/extract.ts
/**
	* Turns what the Figma Plugin API exposes into a DocuMode export package. Pure logic: it takes
	* Figma-shaped objects (the property names are Figma's own) and does no I/O except through the
	* helpers it is given, so it can be tested with plain objects. `code.ts` supplies the real ones.
	*
	* Principles:
	*  - Report, never hide: anything not read goes into `unsupported` or `warnings`.
	*  - Read only: this file never changes a document.
	*  - No network: the manifest allows none.
	*/
	const PACKAGE_FORMAT = "documode.figma-export";
	const PACKAGE_VERSION = "1.0.0";
	const PLUGIN_VERSION = "1.0.0";
	const MAX_NODES_PER_COMPONENT = 5e3;
	const MAX_INSTANCE_LOOKUPS = 500;
	const MAX_PREVIEW_BYTES = 15e5;
	const MAX_TOTAL_PREVIEW_BYTES = 3e7;
	const isObject = (value) => typeof value === "object" && value !== null;
	const num = (value, fallback = 0) => typeof value === "number" && isFinite(value) ? value : fallback;
	const rgba = (c, opacity = 1) => ({
		r: c.r,
		g: c.g,
		b: c.b,
		a: num(c.a, 1) * opacity
	});
	function splitPath(name) {
		var _parts$pop;
		const parts = name.split("/").map((part) => part.trim()).filter(Boolean);
		return {
			groupPath: parts,
			leaf: (_parts$pop = parts.pop()) !== null && _parts$pop !== void 0 ? _parts$pop : name
		};
	}
	function measure(value) {
		if (!value || value.unit === "AUTO") return { unit: "AUTO" };
		return _objectSpread2({ unit: value.unit === "PERCENT" ? "PERCENT" : "PIXELS" }, typeof value.value === "number" ? { value: value.value } : {});
	}
	/** Variable aliases anywhere inside a `boundVariables` object, however deeply Figma nests them. */
	function collectAliasIds(value, into, depth = 0) {
		if (depth > 5 || !isObject(value)) return;
		if (Array.isArray(value)) {
			for (const item of value) collectAliasIds(item, into, depth + 1);
			return;
		}
		if (value.type === "VARIABLE_ALIAS" && typeof value.id === "string") {
			into.add(value.id);
			return;
		}
		for (const child of Object.values(value)) collectAliasIds(child, into, depth + 1);
	}
	function collectFromPaints(paints, into) {
		if (!Array.isArray(paints)) return;
		for (const paint of paints) if (isObject(paint)) collectAliasIds(paint.boundVariables, into);
	}
	/** Walks one component's layers for the variables, styles and nested components it uses. */
	async function collectUsage(root) {
		const tokenIds = /* @__PURE__ */ new Set();
		const instanceOfIds = /* @__PURE__ */ new Set();
		let visited = 0;
		let lookups = 0;
		let truncated = false;
		const stack = [root];
		while (stack.length > 0) {
			const node = stack.pop();
			if (++visited > MAX_NODES_PER_COMPONENT) {
				truncated = true;
				break;
			}
			collectAliasIds(node.boundVariables, tokenIds);
			collectFromPaints(node.fills, tokenIds);
			collectFromPaints(node.strokes, tokenIds);
			collectFromPaints(node.effects, tokenIds);
			for (const styleId of [
				node.fillStyleId,
				node.strokeStyleId,
				node.textStyleId,
				node.effectStyleId
			]) if (typeof styleId === "string" && styleId !== "") tokenIds.add(styleId);
			if (node.type === "INSTANCE" && node.getMainComponentAsync && lookups < MAX_INSTANCE_LOOKUPS) {
				lookups += 1;
				try {
					const main = await node.getMainComponentAsync();
					if (main) {
						var _main$parent;
						instanceOfIds.add(((_main$parent = main.parent) === null || _main$parent === void 0 ? void 0 : _main$parent.type) === "COMPONENT_SET" ? main.parent.id : main.id);
					}
				} catch (_unused) {}
			}
			if (node.children) for (const child of node.children) stack.push(child);
		}
		return {
			tokenIds: [...tokenIds],
			instanceOfIds: [...instanceOfIds],
			truncated
		};
	}
	function variableValue(raw, resolvedType) {
		if (isObject(raw) && raw.type === "VARIABLE_ALIAS" && typeof raw.id === "string") return {
			kind: "alias",
			tokenId: raw.id
		};
		switch (resolvedType) {
			case "COLOR": return isObject(raw) && typeof raw.r === "number" ? {
				kind: "color",
				color: rgba(raw)
			} : null;
			case "FLOAT": return typeof raw === "number" && isFinite(raw) ? {
				kind: "float",
				value: raw
			} : null;
			case "STRING": return typeof raw === "string" ? {
				kind: "string",
				value: raw.slice(0, 2e4)
			} : null;
			case "BOOLEAN": return typeof raw === "boolean" ? {
				kind: "boolean",
				value: raw
			} : null;
			default: return null;
		}
	}
	function effectsOf(raw) {
		const effects = [];
		const skipped = [];
		for (const effect of raw !== null && raw !== void 0 ? raw : []) {
			if (!isObject(effect) || effect.visible === false) continue;
			const type = effect.type;
			if ((type === "DROP_SHADOW" || type === "INNER_SHADOW") && isObject(effect.color)) {
				const offset = isObject(effect.offset) ? effect.offset : {};
				effects.push(_objectSpread2({
					type,
					color: rgba(effect.color),
					offsetX: num(offset.x),
					offsetY: num(offset.y),
					radius: Math.max(0, num(effect.radius))
				}, typeof effect.spread === "number" ? { spread: effect.spread } : {}));
			} else if (type === "LAYER_BLUR" || type === "BACKGROUND_BLUR") effects.push({
				type,
				radius: Math.max(0, num(effect.radius))
			});
			else skipped.push(String(type));
		}
		return {
			effects,
			skipped
		};
	}
	function buildTokens(input, report) {
		const tokens = [];
		const collections = new Map(input.collections.map((c) => [c.id, c]));
		for (const variable of input.variables) {
			var _variable$description;
			const collection = collections.get(variable.variableCollectionId);
			const modeName = (modeId) => {
				var _collection$modes$fin, _collection$modes$fin2;
				return (_collection$modes$fin = collection === null || collection === void 0 || (_collection$modes$fin2 = collection.modes.find((mode) => mode.modeId === modeId)) === null || _collection$modes$fin2 === void 0 ? void 0 : _collection$modes$fin2.name) !== null && _collection$modes$fin !== void 0 ? _collection$modes$fin : modeId;
			};
			const { groupPath, leaf } = splitPath(variable.name);
			const values = [];
			for (const [modeId, raw] of Object.entries(variable.valuesByMode)) {
				const value = variableValue(raw, variable.resolvedType);
				if (value) values.push({
					mode: modeName(modeId),
					value
				});
				else report.unsupported(variable.id, `variable “${variable.name}”`, `Its value in mode “${modeName(modeId)}” (${variable.resolvedType}) could not be read.`);
			}
			if (values.length === 0) continue;
			const syntax = variable.codeSyntax;
			tokens.push({
				id: variable.id,
				name: leaf,
				origin: "variable",
				groupPath: [...collection ? [collection.name] : [], ...groupPath],
				description: ((_variable$description = variable.description) === null || _variable$description === void 0 ? void 0 : _variable$description.trim()) || null,
				scopes: variable.scopes ? [...variable.scopes] : null,
				codeSyntax: syntax && Object.keys(syntax).length > 0 ? _objectSpread2({}, syntax) : null,
				values
			});
		}
		let skippedPaints = 0;
		for (const style of input.paintStyles) {
			var _style$paints;
			const paints = ((_style$paints = style.paints) !== null && _style$paints !== void 0 ? _style$paints : []).filter((p) => !isObject(p) || p.visible !== false);
			const paint = paints[0];
			if (paints.length === 1 && isObject(paint) && paint.type === "SOLID" && isObject(paint.color)) {
				var _style$description;
				const { groupPath, leaf } = splitPath(style.name);
				tokens.push({
					id: style.id,
					name: leaf,
					origin: "paint-style",
					groupPath,
					description: ((_style$description = style.description) === null || _style$description === void 0 ? void 0 : _style$description.trim()) || null,
					scopes: null,
					codeSyntax: null,
					values: [{
						mode: "default",
						value: {
							kind: "color",
							color: rgba(paint.color, num(paint.opacity, 1))
						}
					}]
				});
			} else skippedPaints += 1;
		}
		if (skippedPaints > 0) report.unsupported(null, "paint styles", `${skippedPaints} colour style${skippedPaints === 1 ? "" : "s"} use gradients, images or several fills; only single solid colours are exported.`);
		for (const style of input.textStyles) {
			var _style$description2, _style$letterSpacing;
			if (!style.fontName || typeof style.fontSize !== "number") continue;
			const { groupPath, leaf } = splitPath(style.name);
			tokens.push({
				id: style.id,
				name: leaf,
				origin: "text-style",
				groupPath,
				description: ((_style$description2 = style.description) === null || _style$description2 === void 0 ? void 0 : _style$description2.trim()) || null,
				scopes: null,
				codeSyntax: null,
				values: [{
					mode: "default",
					value: {
						kind: "typography",
						fontFamily: style.fontName.family,
						fontStyle: style.fontName.style,
						fontSize: style.fontSize,
						lineHeight: measure(style.lineHeight),
						letterSpacing: measure((_style$letterSpacing = style.letterSpacing) !== null && _style$letterSpacing !== void 0 ? _style$letterSpacing : {
							unit: "PERCENT",
							value: 0
						})
					}
				}]
			});
		}
		const skippedEffects = /* @__PURE__ */ new Set();
		for (const style of input.effectStyles) {
			var _style$description3;
			const { effects, skipped } = effectsOf(style.effects);
			skipped.forEach((kind) => skippedEffects.add(kind));
			if (effects.length === 0) continue;
			const { groupPath, leaf } = splitPath(style.name);
			tokens.push({
				id: style.id,
				name: leaf,
				origin: "effect-style",
				groupPath,
				description: ((_style$description3 = style.description) === null || _style$description3 === void 0 ? void 0 : _style$description3.trim()) || null,
				scopes: null,
				codeSyntax: null,
				values: [{
					mode: "default",
					value: {
						kind: "effects",
						effects
					}
				}]
			});
		}
		if (skippedEffects.size > 0) report.unsupported(null, "effects", `Effect types not exported: ${[...skippedEffects].join(", ")}.`);
		return tokens;
	}
	const PROPERTY_TYPES = [
		"VARIANT",
		"BOOLEAN",
		"TEXT",
		"INSTANCE_SWAP"
	];
	function parseVariantName(name) {
		const values = {};
		for (const pair of name.split(",")) {
			const at = pair.indexOf("=");
			if (at > 0) values[pair.slice(0, at).trim()] = pair.slice(at + 1).trim();
		}
		return values;
	}
	const sizeOf = (node) => node && isFinite(node.width) && isFinite(node.height) ? {
		width: Math.round(node.width * 100) / 100,
		height: Math.round(node.height * 100) / 100
	} : null;
	var Report = class {
		constructor() {
			this.gaps = [];
			this.warnings = [];
			this.seen = /* @__PURE__ */ new Set();
		}
		unsupported(entityId, property, reason) {
			const key = `${entityId}|${property}|${reason}`;
			if (this.seen.has(key) || this.gaps.length >= 1e3) return;
			this.seen.add(key);
			this.gaps.push({
				entityId,
				property,
				reason
			});
		}
		warn(code, severity, message, entityId) {
			if (this.warnings.length < 1e3) this.warnings.push(_objectSpread2({
				code,
				severity,
				message
			}, entityId ? { entityId } : {}));
		}
	};
	async function buildPackage(input) {
		var _input$progress;
		const report = new Report();
		const say = (_input$progress = input.progress) !== null && _input$progress !== void 0 ? _input$progress : (() => void 0);
		const included = input.pages.filter((page) => page.included);
		say("Reading variables and styles…");
		const tokens = buildTokens(input, report);
		const components = [];
		const files = {};
		let previewBytes = 0;
		let previewCount = 0;
		let previewsSkipped = 0;
		const seenComponents = /* @__PURE__ */ new Set();
		for (const page of included) {
			say(`Reading page “${page.name}”…`);
			for (const node of page.components) {
				var _node$parent, _node$children, _node$description, _ref, _node$defaultVariant2, _node$documentationLi;
				if (node.type === "COMPONENT" && ((_node$parent = node.parent) === null || _node$parent === void 0 ? void 0 : _node$parent.type) === "COMPONENT_SET") continue;
				if (seenComponents.has(node.id)) continue;
				seenComponents.add(node.id);
				const isSet = node.type === "COMPONENT_SET";
				const variantNodes = isSet ? ((_node$children = node.children) !== null && _node$children !== void 0 ? _node$children : []).filter((child) => child.type === "COMPONENT") : [];
				let definitions = {};
				try {
					var _node$componentProper;
					definitions = (_node$componentProper = node.componentPropertyDefinitions) !== null && _node$componentProper !== void 0 ? _node$componentProper : {};
				} catch (_unused2) {
					report.unsupported(node.id, `properties of “${node.name}”`, "Figma did not allow reading its property definitions.");
				}
				const properties = [];
				for (const [key, definition] of Object.entries(definitions)) {
					const type = PROPERTY_TYPES.find((t) => t === definition.type);
					if (!type) {
						report.unsupported(node.id, `property “${key}” of “${node.name}”`, `Property type ${definition.type} is not supported.`);
						continue;
					}
					const dv = definition.defaultValue;
					properties.push({
						id: key,
						name: key.replace(/#\d+:\d+$/, ""),
						type,
						defaultValue: typeof dv === "string" || typeof dv === "boolean" || typeof dv === "number" ? dv : null,
						options: type === "VARIANT" && definition.variantOptions ? [...definition.variantOptions] : null
					});
				}
				const usage = await collectUsage(node);
				if (usage.truncated) report.warn("usage-truncated", "warning", `“${node.name}” has so many layers that only the first ${MAX_NODES_PER_COMPONENT} were scanned for tokens and nested components.`, node.id);
				let previewFile = null;
				if (input.options.includePreviews) {
					var _node$defaultVariant;
					const target = isSet ? (_node$defaultVariant = node.defaultVariant) !== null && _node$defaultVariant !== void 0 ? _node$defaultVariant : variantNodes[0] : node;
					if (!target) previewsSkipped += 1;
					else if (previewCount >= input.options.previewLimit || previewBytes >= MAX_TOTAL_PREVIEW_BYTES) previewsSkipped += 1;
					else try {
						const bytes = await input.exportPng(target, input.options.previewMaxSide);
						if (bytes.length > MAX_PREVIEW_BYTES) {
							previewsSkipped += 1;
							report.warn("preview-too-large", "info", `The preview of “${node.name}” was left out because the image is too large.`, node.id);
						} else {
							previewFile = `preview-${node.id.replace(/[^A-Za-z0-9]+/g, "-")}`;
							const data = input.base64(bytes);
							files[previewFile] = {
								mediaType: "image/png",
								encoding: "base64",
								data
							};
							previewBytes += data.length;
							previewCount += 1;
						}
					} catch (_unused3) {
						previewsSkipped += 1;
						report.warn("preview-failed", "info", `A preview of “${node.name}” could not be exported.`, node.id);
					}
				}
				components.push({
					id: node.id,
					name: node.name,
					kind: isSet ? "component-set" : "component",
					pageId: page.id,
					description: ((_node$description = node.description) === null || _node$description === void 0 ? void 0 : _node$description.trim()) || null,
					size: sizeOf(isSet ? (_ref = (_node$defaultVariant2 = node.defaultVariant) !== null && _node$defaultVariant2 !== void 0 ? _node$defaultVariant2 : variantNodes[0]) !== null && _ref !== void 0 ? _ref : node : node),
					links: ((_node$documentationLi = node.documentationLinks) !== null && _node$documentationLi !== void 0 ? _node$documentationLi : []).map((link) => link.uri).slice(0, 20),
					previewFile,
					properties,
					variants: variantNodes.slice(0, 2e3).map((variant) => ({
						id: variant.id,
						name: variant.name,
						propertyValues: parseVariantName(variant.name),
						size: sizeOf(variant)
					})),
					tokenIds: usage.tokenIds,
					instanceOfIds: usage.instanceOfIds.filter((id) => id !== node.id)
				});
			}
		}
		if (previewsSkipped > 0) report.warn("previews-skipped", "info", `${previewsSkipped} component${previewsSkipped === 1 ? " has" : "s have"} no preview image (limit, size or export failure).`);
		if (!input.options.includePreviews) report.unsupported(null, "component previews", "Preview images were switched off for this export.");
		report.unsupported(null, "auto layout, padding and spacing values", "Component layout settings are not extracted by this version of the plugin; only overall width and height are.");
		report.unsupported(null, "icon and image assets", "Only component preview images are exported; icons and other images are not packaged.");
		report.unsupported(null, "layout grid and grid styles", "Grid styles are not extracted.");
		report.unsupported(null, "variable use inside components", "Only variables and styles applied directly to layers are found; values inherited from nested instances are attributed to those instances.");
		if (components.length === 0) report.warn("no-components", "warning", "No components were found on the included pages. Components must be published as main components in this file.");
		return {
			format: PACKAGE_FORMAT,
			schemaVersion: PACKAGE_VERSION,
			extractedAt: input.now(),
			generator: {
				name: "DocuMode Figma plugin",
				version: PLUGIN_VERSION
			},
			source: {
				fileKey: input.file.fileKey,
				documodeFileId: input.file.documodeFileId,
				fileName: input.file.name,
				editorType: input.file.editorType,
				scope: included.length === input.pages.length ? "file" : "pages"
			},
			pages: input.pages.map((page) => ({
				id: page.id,
				name: page.name,
				included: page.included
			})),
			components,
			tokens,
			files,
			unsupported: report.gaps,
			warnings: report.warnings
		};
	}

// figma-plugin/src/code.ts
/**
	* Runs in Figma's plugin sandbox. A thin bridge: it reads the open file through the Plugin API
	* and hands plain objects to `extract.ts`, which does the real work. It never writes to the
	* design (the single exception is a private id stored on the file so a later export can be
	* recognised as the same file) and has no network access.
	*/
	figma.showUI(__html__, {
		width: 440,
		height: 600,
		themeColors: true
	});
	const FILE_ID_KEY = "documodeFileId";
	function randomId() {
		let id = "";
		for (let i = 0; i < 24; i++) id += Math.floor(Math.random() * 16).toString(16);
		return `dm-${id}`;
	}
	/** An id stored in the file itself, so renaming the file does not make it look new. */
	function fileIdentity() {
		try {
			const existing = figma.root.getPluginData(FILE_ID_KEY);
			if (existing) return existing;
			const created = randomId();
			figma.root.setPluginData(FILE_ID_KEY, created);
			return created;
		} catch (_unused) {
			return null;
		}
	}
	function sendInit() {
		figma.ui.postMessage({
			type: "init",
			fileName: figma.root.name,
			editorType: figma.editorType,
			pages: figma.root.children.map((page) => ({
				id: page.id,
				name: page.name
			}))
		});
	}
	async function extract(message) {
		var _figma$fileKey;
		const progress = (text) => figma.ui.postMessage({
			type: "progress",
			message: text
		});
		const chosen = new Set(message.pageIds);
		const pages = [];
		for (const page of figma.root.children) {
			const included = chosen.has(page.id);
			let components = [];
			if (included) {
				progress(`Loading page “${page.name}”…`);
				await page.loadAsync();
				components = page.findAllWithCriteria({ types: ["COMPONENT", "COMPONENT_SET"] });
			}
			pages.push({
				id: page.id,
				name: page.name,
				included,
				components
			});
		}
		progress("Reading variables and styles…");
		const [collections, variables, paintStyles, textStyles, effectStyles] = await Promise.all([
			figma.variables.getLocalVariableCollectionsAsync(),
			figma.variables.getLocalVariablesAsync(),
			figma.getLocalPaintStylesAsync(),
			figma.getLocalTextStylesAsync(),
			figma.getLocalEffectStylesAsync()
		]);
		const documodeFileId = fileIdentity();
		const result = await buildPackage({
			file: {
				name: figma.root.name,
				fileKey: (_figma$fileKey = figma.fileKey) !== null && _figma$fileKey !== void 0 ? _figma$fileKey : null,
				documodeFileId,
				editorType: figma.editorType
			},
			pages,
			collections,
			variables,
			paintStyles,
			textStyles,
			effectStyles,
			options: {
				includePreviews: message.includePreviews,
				previewMaxSide: 480,
				previewLimit: 150
			},
			exportPng: (node, maxSide) => {
				const longest = Math.max(node.width, node.height, 1);
				const scale = Math.min(2, Math.max(.05, maxSide / longest));
				return node.exportAsync({
					format: "PNG",
					constraint: {
						type: "SCALE",
						value: scale
					}
				});
			},
			base64: (bytes) => figma.base64Encode(bytes),
			now: () => (/* @__PURE__ */ new Date()).toISOString(),
			progress
		});
		if (documodeFileId === null) result.warnings.push({
			code: "file-id-not-stored",
			severity: "warning",
			message: "This file is view-only, so the plugin could not store an id in it. A later export is recognised by the file name; renaming the file would make it look new."
		});
		figma.ui.postMessage({
			type: "result",
			json: JSON.stringify(result),
			summary: {
				components: result.components.length,
				tokens: result.tokens.length,
				previews: Object.keys(result.files).length,
				warnings: result.warnings,
				unsupported: result.unsupported
			}
		});
	}
	figma.ui.onmessage = (message) => {
		if (message.type === "close") {
			figma.closePlugin();
			return;
		}
		extract(message).catch((error) => {
			figma.ui.postMessage({
				type: "error",
				message: error instanceof Error ? error.message : "The export failed."
			});
		});
	};
	sendInit();

})();