/*
    *  ---------------------------------------------------------------------------  *
    *  -----  post-prettier-style.mjs  --  /scripts/post-prettier-style.mjs  -----  *
    *  --------------------------------------------------------------------------- *
 */

import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { extname, join } from "node:path";


const ROOT = process.cwd();
const EXTENSIONS = new Set([".js", ".ts", ".astro", ".mjs", ".vue"]);
const IGNORED_DIRS = new Set(["node_modules", "dist", ".astro"]);

/**
 * Recorre el proyecto y devuelve rutas de archivos formateables.
 *
 * @param {string} dir
 * @param {string[]} files
 * @returns {string[]}
 */
function collectFiles(dir, files = []) {

    for (const entry of readdirSync(dir)) {
        const filePath = join(dir, entry);
        const stats = statSync(filePath);

        if (stats.isDirectory()) {
            if (!IGNORED_DIRS.has(entry)) {
                collectFiles(filePath, files);
            }

            continue;
        }

        if (EXTENSIONS.has(extname(entry))) {
            files.push(filePath);
        }
    }

    return files;
}



/**
 * Restaura la indentación interna del banner del archivo.
 *
 * @param {string} content
 * @returns {string}
 */
function fixBannerIndent(content) {

    return content.replace(
        /\/\*\n((?: \*[^\n]*\n){3}) \*\//g,
        (match, innerLines) => {

            const fixedInnerLines = innerLines.replace(/^ /gm, "    ");
            return `/*\n${fixedInnerLines} */`;
        },
    );
}



/**
 * Indica si la línea abre una sentencia import.
 *
 * @param {string} line
 * @returns {boolean}
 */
function isImportStart(line) {

    //  -----  reconocer imports de una línea y multilínea  -----
    return line.startsWith("import ");
}



/**
 * Copia una sentencia import completa, incluidas las multilínea.
 *
 * @param {string[]} lines
 * @param {number} index
 * @param {string[]} result
 * @returns {number}
 */
function consumeImportStatement(lines, index, result) {

    //  -----  recorrer la sentencia hasta el punto y coma final  -----
    while (index < lines.length) {
        /** - `línea actual del import` */
        const line = lines[index];

        //  -----  omitir saltos internos de un import todavía abierto  -----
        if (line.trim() === "") {
            index += 1;
            continue;
        }

        //  -----  conservar la línea útil del import  -----
        result.push(line);
        index += 1;

        //  -----  cerrar la sentencia cuando termina en punto y coma  -----
        if (line.trim().endsWith(";")) {
            break;
        }
    }

    //  -----  devolver el índice siguiente al import  -----
    return index;
}



/**
 * Garantiza dos líneas en blanco tras un bloque de imports.
 *
 * @param {string} content
 * @returns {string}
 */
function fixDoubleBlankAfterImports(content) {

    /** - `líneas del archivo` */
    const lines = content.split("\n");
    /** - `líneas ya normalizadas` */
    const result = [];
    /** - `índice de lectura` */
    let index = 0;

    //  -----  recorrer el archivo buscando bloques de import  -----
    while (index < lines.length) {
        //  -----  copiar cualquier línea que no abra un import  -----
        if (!isImportStart(lines[index])) {
            result.push(lines[index]);
            index += 1;
            continue;
        }

        //  -----  consumir imports consecutivos, también los multilínea  -----
        while (index < lines.length && isImportStart(lines[index])) {
            index = consumeImportStatement(lines, index, result);
        }

        /** - `saltos en blanco después del bloque de imports` */
        let blankCount = 0;

        //  -----  contar las líneas vacías que siguen al bloque  -----
        while (index < lines.length && lines[index].trim() === "") {
            blankCount += 1;
            index += 1;
        }

        //  -----  dejar dos saltos si todavía queda contenido  -----
        if (index < lines.length && blankCount < 2) {
            result.push("");
            result.push("");
        }
        //  -----  conservar los saltos que ya eran suficientes  -----
        else {
            //  -----  reponer cada línea en blanco original  -----
            for (let blankIndex = 0; blankIndex < blankCount; blankIndex += 1) {
                result.push("");
            }
        }
    }

    //  -----  reconstruir el archivo  -----
    return result.join("\n");
}



/**
 * Garantiza dos líneas en blanco antes de exports de módulo tras un bloque.
 *
 * @param {string} content
 * @returns {string}
 */
function fixDoubleBlankBeforeExport(content) {

    return content.replace(
        /(\}\);)\n(\n*)(export )/g,
        (match, close, middle, exportKeyword) => {

            const totalNewlines = 1 + middle.length;

            if (totalNewlines >= 3) {
                return match;
            }

            return `${close}\n\n\n${exportKeyword}`;
        },
    );
}

/**
 * Garantiza una línea en blanco tras el banner y antes del primer import.
 *
 * @param {string} content
 * @returns {string}
 */
function fixBlankAfterBanner(content) {
    return content.replace(/( \*\/)\n(import )/g, "$1\n\n$2");
}

/**
 * Garantiza una línea en blanco tras el --- inicial y antes del --- final.
 *
 * @param {string} content
 * @returns {string}
 */
function fixAstroFrontmatterSpacing(content) {
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---\n/);

    if (!frontmatterMatch) {
        return content;
    }

    const body = frontmatterMatch[1].replace(/^\n+/, "").replace(/\n+$/, "");
    const rest = content.slice(frontmatterMatch[0].length);

    return `---\n\n${body}\n\n---\n${rest}`;
}

/**
 * ---------------------------------------------------
 * -----  `skipSpaceAndComments(source, index)`  -----
 * ---------------------------------------------------
 * Avanza el índice hasta el siguiente carácter que no es espacio ni comentario.
 * @param {string} source - Contenido del archivo.
 * @param {number} index - Índice de inicio.
 * @returns {number} - Índice del siguiente carácter significativo.
 */
function skipSpaceAndComments(source, index) {
    /** @type {number} - `índice de lectura` */
    let cursor = index;

    //  -----  saltar espacios y comentarios  -----
    while (cursor < source.length) {
        //  -----  saltar espacio en blanco  -----
        if (/\s/.test(source[cursor])) {
            cursor += 1;

            continue;
        }

        //  -----  saltar comentario de línea  -----
        if (source.startsWith("//", cursor)) {
            /** @type {number} - `fin de la línea del comentario` */
            const lineBreak = source.indexOf("\n", cursor);

            cursor = lineBreak === -1 ? source.length : lineBreak + 1;

            continue;
        }

        //  -----  saltar comentario de bloque  -----
        if (source.startsWith("/*", cursor)) {
            /** @type {number} - `cierre del comentario de bloque` */
            const blockEnd = source.indexOf("*/", cursor + 2);

            cursor = blockEnd === -1 ? source.length : blockEnd + 2;

            continue;
        }

        break;
    }

    //  -----  devolver el índice ya situado  -----
    return cursor;
}

/**
 * ------------------------------------------------------
 * -----  `initializerIsFunction(source, eqIndex)`  -----
 * ------------------------------------------------------
 * Indica si el inicializador de un const/let/var es una función.
 * @param {string} source - Contenido del archivo.
 * @param {number} eqIndex - Índice del signo igual del inicializador.
 * @returns {boolean} - True si el valor asignado es una función.
 */
function initializerIsFunction(source, eqIndex) {
    /** @type {number} - `inicio del inicializador` */
    let cursor = skipSpaceAndComments(source, eqIndex + 1);

    //  -----  saltar el modificador async  -----
    if (
        source.startsWith("async", cursor) &&
        !/[A-Za-z0-9_$]/.test(source[cursor + 5] ?? "")
    ) {
        cursor = skipSpaceAndComments(source, cursor + 5);

        //  -----  función clásica asíncrona  -----
        if (source.startsWith("function", cursor)) {
            //  -----  el inicializador es una función  -----
            return true;
        }
    }

    //  -----  función clásica  -----
    if (source.startsWith("function", cursor)) {
        //  -----  el inicializador es una función  -----
        return true;
    }

    //  -----  el inicializador no abre parámetros ni agrupación  -----
    if (source[cursor] !== "(") {
        //  -----  el inicializador no es una función  -----
        return false;
    }

    /** @type {number} - `posición tras el paréntesis de apertura` */
    const innerStart = skipSpaceAndComments(source, cursor + 1);

    /** @type {number} - `posición tras el grupo de paréntesis balanceado` */
    const afterGroup = skipBalanced(source, cursor, "(", ")");

    /** @type {number} - `primer carácter tras el grupo` */
    const afterCursor = skipSpaceAndComments(source, afterGroup);

    //  -----  flecha justo después de los parámetros  -----
    if (source.startsWith("=>", afterCursor)) {
        //  -----  el inicializador es una flecha  -----
        return true;
    }

    //  -----  tipo de retorno entre los parámetros y la flecha  -----
    if (source[afterCursor] === ":") {
        /** @type {number} - `índice dentro del tipo de retorno` */
        let typeCursor = afterCursor + 1;

        /** @type {number} - `profundidad de genéricos del tipo de retorno` */
        let angleDepth = 0;

        //  -----  buscar la flecha que cierra el tipo de retorno  -----
        while (typeCursor < source.length) {
            //  -----  flecha de la función  -----
            if (source.startsWith("=>", typeCursor) && angleDepth === 0) {
                //  -----  el inicializador es una flecha con tipo de retorno  -----
                return true;
            }

            //  -----  abrir genérico  -----
            if (source[typeCursor] === "<") {
                angleDepth += 1;
            }
            //  -----  cerrar genérico  -----
            else if (source[typeCursor] === ">") {
                angleDepth -= 1;
            }
            //  -----  el tipo terminó sin flecha  -----
            else if (
                (source[typeCursor] === ";" || source[typeCursor] === "{") &&
                angleDepth === 0
            ) {
                //  -----  el inicializador no es una función  -----
                return false;
            }

            typeCursor += 1;
        }
    }

    /** @type {string} - `texto interior del primer grupo de paréntesis` */
    const innerText = source.slice(cursor, afterGroup);

    //  -----  agrupación de una función, como `(async () => {})`  -----
    if (
        (source.startsWith("async", innerStart) ||
            source.startsWith("function", innerStart) ||
            source[innerStart] === "(") &&
        innerText.includes("=>")
    ) {
        //  -----  el inicializador es una función agrupada  -----
        return true;
    }

    //  -----  el valor asignado no es una función  -----
    return false;
}

/**
 * ----------------------------------------------------------------
 * -----  `skipBalanced(source, index, openChar, closeChar)`  -----
 * ----------------------------------------------------------------
 * Devuelve el índice siguiente al cierre que equilibra el carácter de apertura.
 * @param {string} source - Contenido del archivo.
 * @param {number} index - Índice del carácter de apertura.
 * @param {string} openChar - Carácter de apertura.
 * @param {string} closeChar - Carácter de cierre.
 * @returns {number} - Índice siguiente al cierre balanceado.
 */
function skipBalanced(source, index, openChar, closeChar) {
    /** @type {number} - `profundidad del par que se equilibra` */
    let depth = 0;

    /** @type {number} - `índice de lectura` */
    let cursor = index;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    //  -----  avanzar hasta cerrar el grupo  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        //  -----  consumir el escape dentro de una cadena  -----
        if (escaped) {
            escaped = false;
            cursor += 1;

            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar plantilla  -----
            else if (char === "`") {
                inTemplate = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  abrir cadena o plantilla  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir otro nivel del mismo grupo  -----
        if (char === openChar) {
            depth += 1;
        }
        //  -----  cerrar un nivel del grupo  -----
        else if (char === closeChar) {
            depth -= 1;

            //  -----  este cierre equilibra la apertura inicial  -----
            if (depth === 0) {
                //  -----  devolver la posición tras el cierre  -----
                return cursor + 1;
            }
        }

        cursor += 1;
    }

    //  -----  no hubo cierre: devolver el final del texto  -----
    return source.length;
}

/**
 * --------------------------------------------
 * -----  `leadStart(source, declIndex)`  -----
 * --------------------------------------------
 * Incluye el comentario pegado justo encima de la declaración.
 * @param {string} source - Contenido del archivo.
 * @param {number} declIndex - Índice donde empieza la declaración.
 * @returns {number} - Índice donde empieza el comentario asociado, o la declaración.
 */
function leadStart(source, declIndex) {
    /** @type {number} - `inicio del bloque declaración más su comentario` */
    let start = declIndex;

    //  -----  subir por las líneas de comentario contiguas  -----
    while (start > 0) {
        /** @type {number} - `cursor hacia atrás desde el inicio actual` */
        let cursor = start - 1;

        //  -----  ignorar espacios horizontales  -----
        while (
            cursor >= 0 &&
            (source[cursor] === " " || source[cursor] === "\t")
        ) {
            cursor -= 1;
        }

        //  -----  hace falta un salto de línea para mirar la línea anterior  -----
        if (cursor < 0 || source[cursor] !== "\n") {
            break;
        }

        /** @type {number} - `fin de la línea anterior` */
        const lineEnd = cursor;

        /** @type {number} - `inicio de la línea anterior` */
        const lineStart = source.lastIndexOf("\n", lineEnd - 1) + 1;

        /** @type {string} - `texto de la línea anterior sin espacios extremos` */
        const trimmed = source.slice(lineStart, lineEnd).trim();

        //  -----  una línea en blanco separa el comentario de otra cosa  -----
        if (trimmed === "") {
            break;
        }

        /** @type {boolean} - `true si la línea anterior es un comentario` */
        const isCommentLine =
            trimmed.startsWith("//") ||
            trimmed.startsWith("/*") ||
            trimmed.startsWith("*") ||
            trimmed.startsWith("*/");

        //  -----  la línea anterior no documenta esta declaración  -----
        if (!isCommentLine) {
            break;
        }

        start = lineStart;
    }

    //  -----  devolver el inicio del comentario o de la declaración  -----
    return start;
}

/**
 * -------------------------------------------
 * -----  `collectDeclarations(source)`  -----
 * -------------------------------------------
 * Localiza variables, funciones, interfaces y alias de tipo.
 * @param {string} source - Contenido del archivo.
 * @returns {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }[]} - Declaraciones encontradas.
 */
function collectDeclarations(source) {
    /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }[]} - `declaraciones acumuladas` */
    const declarations = [];

    /** @type {number} - `índice de lectura` */
    let cursor = 0;

    /** @type {number} - `profundidad de llaves` */
    let braceDepth = 0;

    /** @type {number} - `profundidad de paréntesis` */
    let parenDepth = 0;

    /** @type {number} - `profundidad de corchetes` */
    let bracketDepth = 0;

    /** @type {boolean} - `true dentro de un comentario de línea` */
    let inLineComment = false;

    /** @type {boolean} - `true dentro de un comentario de bloque` */
    let inBlockComment = false;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    /** @type {number[]} - `profundidad de llaves al abrir cada interpolación` */
    const templateMarks = [];

    //  -----  recorrer el archivo  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        /** @type {string} - `carácter siguiente` */
        const nextChar = source[cursor + 1] ?? "";

        //  -----  comentario de línea  -----
        if (inLineComment) {
            //  -----  el salto de línea cierra el comentario  -----
            if (char === "\n") {
                inLineComment = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  comentario de bloque  -----
        if (inBlockComment) {
            //  -----  cerrar comentario de bloque  -----
            if (char === "*" && nextChar === "/") {
                inBlockComment = false;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
                cursor += 1;

                continue;
            }

            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
                cursor += 1;

                continue;
            }

            //  -----  cerrar plantilla  -----
            if (char === "`") {
                inTemplate = false;
                cursor += 1;

                continue;
            }

            //  -----  entrar en la interpolación  -----
            if (char === "$" && nextChar === "{") {
                templateMarks.push(braceDepth);
                inTemplate = false;
                braceDepth += 1;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cerrar interpolación y volver a la plantilla  -----
        if (
            char === "}" &&
            templateMarks.length > 0 &&
            braceDepth - 1 === templateMarks[templateMarks.length - 1]
        ) {
            braceDepth -= 1;
            templateMarks.pop();
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir comentario de línea  -----
        if (char === "/" && nextChar === "/") {
            inLineComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir comentario de bloque  -----
        if (char === "/" && nextChar === "*") {
            inBlockComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir cadena simple  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;

            continue;
        }

        /** @type {boolean} - `true si aquí puede empezar una sentencia` */
        const atStatement =
            parenDepth === 0 &&
            bracketDepth === 0 &&
            templateMarks.length === 0;

        //  -----  probar si aquí empieza una variable o una función  -----
        if (atStatement) {
            /** @type {RegExpMatchArray | null} - `coincidencia de export, async y la palabra clave` */
            const keywordMatch = source
                .slice(cursor)
                .match(
                    /^(export\s+)?(default\s+)?(async\s+)?(declare\s+)?(function|const|let|var|interface|type)\b/,
                );

            /** @type {string} - `carácter significativo anterior` */
            const previous = previousSignificant(source, cursor);

            /** @type {boolean} - `true si el carácter anterior cierra una sentencia` */
            const boundary =
                previous === "" ||
                previous === ";" ||
                previous === "{" ||
                previous === "}";

            //  -----  registrar la declaración y saltar hasta su final  -----
            if (
                keywordMatch &&
                boundary &&
                !(keywordMatch[2] && keywordMatch[5] !== "function")
            ) {
                /** @type {string} - `palabra clave de la declaración` */
                const keyword = keywordMatch[5];

                /** @type {"fn" | "var" | "iface" | "type"} - `clase de declaración` */
                const kind =
                    keyword === "interface"
                        ? "iface"
                        : keyword === "type"
                          ? "type"
                          : keyword === "function" ||
                              declarationIsFunction(source, cursor, braceDepth)
                            ? "fn"
                            : "var";

                /** @type {number} - `fin exclusivo de la sentencia` */
                const end = statementEnd(source, cursor, braceDepth);

                declarations.push({

                    kind,
                    start: cursor,
                    end,
                    depth: braceDepth,
                });

                cursor = end;

                continue;
            }
        }

        //  -----  actualizar profundidades del código  -----
        if (char === "{") {
            braceDepth += 1;
        }
        //  -----  cerrar llave  -----
        else if (char === "}") {
            braceDepth -= 1;
        }
        //  -----  abrir paréntesis  -----
        else if (char === "(") {
            parenDepth += 1;
        }
        //  -----  cerrar paréntesis  -----
        else if (char === ")") {
            parenDepth -= 1;
        }
        //  -----  abrir corchete  -----
        else if (char === "[") {
            bracketDepth += 1;
        }
        //  -----  cerrar corchete  -----
        else if (char === "]") {
            bracketDepth -= 1;
        }

        cursor += 1;
    }

    //  -----  devolver las declaraciones en orden  -----
    return declarations;
}

/**
 * --------------------------------------------------
 * -----  `previousSignificant(source, index)`  -----
 * --------------------------------------------------
 * Devuelve el carácter significativo anterior, saltando comentarios.
 * @param {string} source - Contenido del archivo.
 * @param {number} index - Índice de referencia.
 * @returns {string} - Carácter anterior o cadena vacía.
 */
function previousSignificant(source, index) {
    /** @type {number} - `cursor hacia atrás` */
    let cursor = index - 1;

    //  -----  retroceder hasta un carácter que no sea espacio ni comentario  -----
    while (cursor >= 0) {
        //  -----  saltar espacio  -----
        if (/\s/.test(source[cursor])) {
            cursor -= 1;

            continue;
        }

        //  -----  saltar comentario de bloque  -----
        if (source[cursor] === "/" && source[cursor - 1] === "*") {
            /** @type {number} - `inicio del comentario de bloque` */
            const blockStart = source.lastIndexOf("/*", cursor - 1);

            cursor = blockStart - 1;

            continue;
        }

        /** @type {number} - `inicio de la línea actual` */
        const lineStart = source.lastIndexOf("\n", cursor) + 1;

        /** @type {number} - `posición de un comentario de línea en esta línea` */
        const lineComment = source.slice(lineStart, cursor + 1).indexOf("//");

        //  -----  saltar comentario de línea  -----
        if (lineComment !== -1) {
            cursor = lineStart + lineComment - 1;

            continue;
        }

        //  -----  devolver el carácter encontrado  -----
        return source[cursor];
    }

    //  -----  no hay carácter anterior  -----
    return "";
}

/**
 * ----------------------------------------------------------------
 * -----  `declarationIsFunction(source, start, braceDepth)`  -----
 * ----------------------------------------------------------------
 * Indica si un const/let/var asigna una función.
 * @param {string} source - Contenido del archivo.
 * @param {number} start - Índice de la palabra clave.
 * @param {number} braceDepth - Profundidad de llaves de la sentencia.
 * @returns {boolean} - True si el valor asignado es una función.
 */
function declarationIsFunction(source, start, braceDepth) {
    /** @type {number} - `índice de lectura` */
    let cursor = start;

    /** @type {number} - `profundidad de llaves relativa a la sentencia` */
    let brace = braceDepth;

    /** @type {number} - `profundidad de paréntesis` */
    let paren = 0;

    /** @type {number} - `profundidad de corchetes` */
    let bracket = 0;

    //  -----  buscar el igual del inicializador en el nivel de la sentencia  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        //  -----  igual del inicializador  -----
        if (
            char === "=" &&
            brace === braceDepth &&
            paren === 0 &&
            bracket === 0
        ) {
            //  -----  comprobar si el valor asignado es una función  -----
            return initializerIsFunction(source, cursor);
        }

        //  -----  la sentencia terminó antes del igual  -----
        if (
            char === ";" &&
            brace === braceDepth &&
            paren === 0 &&
            bracket === 0
        ) {
            //  -----  la sentencia no asigna una función  -----
            return false;
        }

        //  -----  abrir llave  -----
        if (char === "{") {
            brace += 1;
        }
        //  -----  cerrar llave  -----
        else if (char === "}") {
            brace -= 1;
        }
        //  -----  abrir paréntesis  -----
        else if (char === "(") {
            paren += 1;
        }
        //  -----  cerrar paréntesis  -----
        else if (char === ")") {
            paren -= 1;
        }
        //  -----  abrir corchete  -----
        else if (char === "[") {
            bracket += 1;
        }
        //  -----  cerrar corchete  -----
        else if (char === "]") {
            bracket -= 1;
        }

        cursor += 1;
    }

    //  -----  no hay inicializador de función  -----
    return false;
}

/**
 * -------------------------------------------------------
 * -----  `statementEnd(source, start, braceDepth)`  -----
 * -------------------------------------------------------
 * Devuelve el índice exclusivo donde termina la sentencia.
 * @param {string} source - Contenido del archivo.
 * @param {number} start - Índice de inicio de la sentencia.
 * @param {number} braceDepth - Profundidad de llaves al empezar la sentencia.
 * @returns {number} - Índice exclusivo del final.
 */
function statementEnd(source, start, braceDepth) {
    /** @type {number} - `índice de lectura` */
    let cursor = start;

    /** @type {number} - `profundidad de llaves` */
    let brace = braceDepth;

    /** @type {number} - `profundidad de paréntesis` */
    let paren = 0;

    /** @type {number} - `profundidad de corchetes` */
    let bracket = 0;

    /** @type {boolean} - `true si la sentencia abrió un bloque` */
    let openedBlock = false;

    /** @type {boolean} - `true dentro de un comentario de línea` */
    let inLineComment = false;

    /** @type {boolean} - `true dentro de un comentario de bloque` */
    let inBlockComment = false;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    /** @type {number[]} - `profundidad de llaves al abrir cada interpolación` */
    const templateMarks = [];

    //  -----  avanzar hasta el cierre de la sentencia  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        /** @type {string} - `carácter siguiente` */
        const nextChar = source[cursor + 1] ?? "";

        //  -----  comentario de línea  -----
        if (inLineComment) {
            //  -----  el salto de línea cierra el comentario  -----
            if (char === "\n") {
                inLineComment = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  comentario de bloque  -----
        if (inBlockComment) {
            //  -----  cerrar comentario de bloque  -----
            if (char === "*" && nextChar === "/") {
                inBlockComment = false;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;

            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
                cursor += 1;

                continue;
            }

            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
                cursor += 1;

                continue;
            }

            //  -----  cerrar plantilla  -----
            if (char === "`") {
                inTemplate = false;
                cursor += 1;

                continue;
            }

            //  -----  entrar en la interpolación  -----
            if (char === "$" && nextChar === "{") {
                templateMarks.push(brace);
                inTemplate = false;
                brace += 1;
                cursor += 2;

                continue;
            }

            cursor += 1;

            continue;
        }

        //  -----  cerrar interpolación  -----
        if (
            char === "}" &&
            templateMarks.length > 0 &&
            brace - 1 === templateMarks[templateMarks.length - 1]
        ) {
            brace -= 1;
            templateMarks.pop();
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir comentario de línea  -----
        if (char === "/" && nextChar === "/") {
            inLineComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir comentario de bloque  -----
        if (char === "/" && nextChar === "*") {
            inBlockComment = true;
            cursor += 2;

            continue;
        }

        //  -----  abrir cadena simple  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;

            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;

            continue;
        }

        //  -----  punto y coma al nivel de la sentencia  -----
        if (
            char === ";" &&
            brace === braceDepth &&
            paren === 0 &&
            bracket === 0 &&
            templateMarks.length === 0
        ) {
            //  -----  devolver la posición tras el punto y coma  -----
            return cursor + 1;
        }

        //  -----  abrir llave  -----
        if (char === "{") {
            //  -----  el bloque pertenece a esta sentencia  -----
            if (brace === braceDepth && paren === 0 && bracket === 0) {
                openedBlock = true;
            }

            brace += 1;
        }
        //  -----  cerrar llave  -----
        else if (char === "}") {
            brace -= 1;

            //  -----  cierre del bloque de una función sin punto y coma  -----
            if (
                openedBlock &&
                brace === braceDepth &&
                paren === 0 &&
                bracket === 0 &&
                templateMarks.length === 0
            ) {
                /** @type {number} - `siguiente carácter tras el bloque` */
                const afterBlock = skipSpaceAndComments(source, cursor + 1);

                //  -----  incluir el punto y coma si existe  -----
                if (source[afterBlock] === ";") {
                    //  -----  devolver la posición tras el punto y coma  -----
                    return afterBlock + 1;
                }

                //  -----  devolver la posición tras la llave  -----
                return cursor + 1;
            }
        }
        //  -----  abrir paréntesis  -----
        else if (char === "(") {
            paren += 1;
        }
        //  -----  cerrar paréntesis  -----
        else if (char === ")") {
            paren -= 1;
        }
        //  -----  abrir corchete  -----
        else if (char === "[") {
            bracket += 1;
        }
        //  -----  cerrar corchete  -----
        else if (char === "]") {
            bracket -= 1;
        }

        cursor += 1;
    }

    //  -----  la sentencia llega hasta el final del archivo  -----
    return source.length;
}

/**
 * ---------------------------------------------
 * -----  `fixDeclarationSpacing(source)`  -----
 * ---------------------------------------------
 * Deja tres líneas en blanco entre función y función.
 * @param {string} source - Contenido del archivo.
 * @returns {string} - Contenido con el espaciado de declaraciones aplicado.
 */
function fixDeclarationSpacing(source) {
    /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }[]} - `declaraciones del archivo` */
    const declarations = collectDeclarations(source);

    /** @type {string} - `contenido con los huecos ya reescritos` */
    let result = source;

    //  -----  reescribir desde el final para conservar los índices anteriores  -----
    for (
        /** @type {number} */ let index = declarations.length - 1;
        index >= 1;
        index -= 1
    ) {
        /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }} - `declaración anterior` */
        const previous = declarations[index - 1];

        /** @type {{ kind: "fn" | "var" | "iface" | "type", start: number, end: number, depth: number }} - `declaración actual` */
        const current = declarations[index];

        //  -----  solo separar declaraciones hermanas  -----
        if (previous.depth !== current.depth) {
            continue;
        }

        /** @type {number} - `inicio del comentario pegado a la declaración actual` */
        const currentLead = leadStart(source, current.start);

        //  -----  el comentario no puede solaparse con la declaración anterior  -----
        if (currentLead < previous.end) {
            continue;
        }

        /** @type {string} - `texto entre las dos declaraciones` */
        const gap = source.slice(previous.end, currentLead);

        //  -----  no hay solo espacio: hay otra sentencia en medio  -----
        if (!/^\s*$/.test(gap)) {
            continue;
        }

        /** @type {boolean} - `true si las dos declaraciones son funciones hermanas` */
        const needsThreeLines = previous.kind === "fn" && current.kind === "fn";

        //  -----  este par no cambia de espaciado  -----
        if (!needsThreeLines) {
            continue;
        }

        result =
            result.slice(0, previous.end) +
            "\n\n\n\n" +
            result.slice(currentLead);
    }

    //  -----  devolver el contenido separado  -----
    return result;
}

/**
 * ---------------------------------------------------------
 * -----  `fixAstroScriptDeclarationSpacing(content)`  -----
 * ---------------------------------------------------------
 * Deja tres líneas en blanco entre funciones dentro de cada etiqueta script.
 * @param {string} content - Contenido del archivo Astro.
 * @returns {string} - Contenido con el espaciado de funciones en los scripts.
 */
function fixAstroScriptDeclarationSpacing(content) {
    //  -----  reescribir el cuerpo de cada etiqueta script  -----
    return content.replace(
        /(<script\b[^>]*>)([\s\S]*?)(<\/script>)/gi,
        (
            /** @type {string} */ _match,
            /** @type {string} */ openTag,
            /** @type {string} */ body,
            /** @type {string} */ closeTag,
        ) => {

            //  -----  devolver el script con las funciones ya separadas  -----
            return `${openTag}${fixLeadingBlankInFunctions(fixFunctionSignatureLines(fixDeclarationSpacing(body)))}${closeTag}`;
        },
    );
}

/**
 * ------------------------------------------------------
 * -----  `collapseSignatureText(signature)`  -----
 * ------------------------------------------------------
 * Junta parámetros y tipo de retorno en una sola línea.
 * @param {string} signature - Firma multilínea de la función.
 * @returns {string} - Firma en una sola línea.
 */
function collapseSignatureText(signature) {
    //  -----  unir las líneas de la firma en un solo texto  -----
    return signature
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line !== "")
        .join(" ")
        .replace(/\(\s+/g, "(")
        .replace(/\s+\)/g, ")")
        .replace(/\{\s+/g, "{ ")
        .replace(/\s+\}/g, " }")
        .replace(/,\s*\)/g, ")")
        .replace(/\s+,/g, ",");
}

/**
 * ---------------------------------------------------------
 * -----  `functionSignatureEnd(source, start)`  -----
 * ---------------------------------------------------------
 * Devuelve el índice exclusivo del final de la firma, incluida la llave de apertura.
 * @param {string} source - Contenido del archivo.
 * @param {number} start - Índice donde empieza la declaración.
 * @returns {number} - Índice exclusivo del final de la firma, o -1 si no hay firma.
 */
function functionSignatureEnd(source, start) {
    /** @type {number} - `índice de lectura` */
    let cursor = start;

    //  -----  buscar el paréntesis que abre los parámetros  -----
    while (cursor < source.length && source[cursor] !== "(") {
        cursor += 1;
    }

    //  -----  no hay lista de parámetros  -----
    if (source[cursor] !== "(") {
        //  -----  indicar que no se encontró la firma  -----
        return -1;
    }

    //  -----  saltar la lista de parámetros  -----
    cursor = skipBalanced(source, cursor, "(", ")");

    /** @type {number} - `primer carácter tras los parámetros` */
    let afterParams = skipSpaceAndComments(source, cursor);

    //  -----  saltar el tipo de retorno si existe  -----
    if (source[afterParams] === ":") {
        /** @type {number} - `profundidad de genéricos, paréntesis, llaves y corchetes` */
        let angle = 0;
        let paren = 0;
        let brace = 0;
        let bracket = 0;

        afterParams += 1;

        //  -----  avanzar hasta la flecha o la llave del cuerpo  -----
        while (afterParams < source.length) {
            /** @type {string} - `carácter actual del tipo de retorno` */
            const char = source[afterParams];

            //  -----  la flecha cierra el tipo de una función flecha  -----
            if (
                source.startsWith("=>", afterParams) &&
                angle === 0 &&
                paren === 0 &&
                brace === 0 &&
                bracket === 0
            ) {
                break;
            }

            //  -----  la llave cierra el tipo de una función clásica  -----
            if (
                char === "{" &&
                angle === 0 &&
                paren === 0 &&
                brace === 0 &&
                bracket === 0
            ) {
                break;
            }

            //  -----  abrir o cerrar agrupaciones del tipo  -----
            if (char === "<") {
                angle += 1;
            } else if (char === ">") {
                angle -= 1;
            } else if (char === "(") {
                paren += 1;
            } else if (char === ")") {
                paren -= 1;
            } else if (char === "{") {
                brace += 1;
            } else if (char === "}") {
                brace -= 1;
            } else if (char === "[") {
                bracket += 1;
            } else if (char === "]") {
                bracket -= 1;
            }

            afterParams += 1;
        }
    }

    /** @type {number} - `posición tras el tipo de retorno` */
    const afterType = skipSpaceAndComments(source, afterParams);

    //  -----  incluir la flecha de una función flecha  -----
    if (source.startsWith("=>", afterType)) {
        /** @type {number} - `posición tras la flecha` */
        const afterArrow = skipSpaceAndComments(source, afterType + 2);

        //  -----  incluir la llave del cuerpo si existe  -----
        if (source[afterArrow] === "{") {
            //  -----  devolver el índice tras la llave  -----
            return afterArrow + 1;
        }

        //  -----  devolver el índice tras la flecha  -----
        return afterType + 2;
    }

    //  -----  incluir la llave de una función clásica  -----
    if (source[afterType] === "{") {
        //  -----  devolver el índice tras la llave  -----
        return afterType + 1;
    }

    //  -----  no se reconoció el cierre de la firma  -----
    return -1;
}

/**
 * --------------------------------------------------------------
 * -----  `fixFunctionSignatureLines(source)`  -----
 * --------------------------------------------------------------
 * Deja los parámetros y el retorno de cada función en una sola línea.
 * @param {string} source - Contenido del archivo.
 * @returns {string} - Contenido con las firmas en una sola línea.
 */
function fixFunctionSignatureLines(source) {
    /** @type {{ start: number, end: number }[]} - `rangos de firmas multilínea` */
    const ranges = [];

    /** @type {number} - `índice de lectura` */
    let cursor = 0;

    /** @type {number} - `profundidad de llaves` */
    let braceDepth = 0;

    /** @type {number} - `profundidad de paréntesis` */
    let parenDepth = 0;

    /** @type {number} - `profundidad de corchetes` */
    let bracketDepth = 0;

    /** @type {boolean} - `true dentro de un comentario de línea` */
    let inLineComment = false;

    /** @type {boolean} - `true dentro de un comentario de bloque` */
    let inBlockComment = false;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    //  -----  recorrer el archivo buscando declaraciones de función  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        /** @type {string} - `carácter siguiente` */
        const nextChar = source[cursor + 1] ?? "";

        //  -----  comentario de línea  -----
        if (inLineComment) {
            //  -----  el salto de línea cierra el comentario  -----
            if (char === "\n") {
                inLineComment = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  comentario de bloque  -----
        if (inBlockComment) {
            //  -----  cerrar comentario de bloque  -----
            if (char === "*" && nextChar === "/") {
                inBlockComment = false;
                cursor += 2;
                continue;
            }

            cursor += 1;
            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
                cursor += 1;
                continue;
            }

            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
                cursor += 1;
                continue;
            }

            //  -----  cerrar plantilla  -----
            if (char === "`") {
                inTemplate = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  abrir comentario de línea  -----
        if (char === "/" && nextChar === "/") {
            inLineComment = true;
            cursor += 2;
            continue;
        }

        //  -----  abrir comentario de bloque  -----
        if (char === "/" && nextChar === "*") {
            inBlockComment = true;
            cursor += 2;
            continue;
        }

        //  -----  abrir cadena simple  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;
            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;
            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;
            continue;
        }

        /** @type {boolean} - `true si aquí puede empezar una sentencia` */
        const atStatement = parenDepth === 0 && bracketDepth === 0;

        //  -----  probar si aquí empieza una función  -----
        if (atStatement) {
            /** @type {RegExpMatchArray | null} - `coincidencia de export, async y la palabra clave` */
            const keywordMatch = source
                .slice(cursor)
                .match(
                    /^(export\s+)?(default\s+)?(async\s+)?(declare\s+)?(function|const|let|var)\b/,
                );

            /** @type {string} - `carácter significativo anterior` */
            const previous = previousSignificant(source, cursor);

            /** @type {boolean} - `true si el carácter anterior cierra una sentencia` */
            const boundary =
                previous === "" ||
                previous === ";" ||
                previous === "{" ||
                previous === "}";

            //  -----  registrar la firma si la declaración es una función  -----
            if (
                keywordMatch &&
                boundary &&
                !(keywordMatch[2] && keywordMatch[5] !== "function")
            ) {
                /** @type {boolean} - `true si la declaración es una función` */
                const isFunction =
                    keywordMatch[5] === "function" ||
                    declarationIsFunction(source, cursor, braceDepth);

                //  -----  guardar el rango si la firma ocupa varias líneas  -----
                if (isFunction) {
                    /** @type {number} - `final exclusivo de la firma` */
                    const signatureEnd = functionSignatureEnd(source, cursor);

                    //  -----  anotar solo las firmas partidas  -----
                    if (
                        signatureEnd > cursor &&
                        source.slice(cursor, signatureEnd).includes("\n")
                    ) {
                        ranges.push({
                            start: cursor,
                            end: signatureEnd,
                        });
                    }
                }
            }
        }

        //  -----  actualizar profundidades del código  -----
        if (char === "{") {
            braceDepth += 1;
        } else if (char === "}") {
            braceDepth -= 1;
        } else if (char === "(") {
            parenDepth += 1;
        } else if (char === ")") {
            parenDepth -= 1;
        } else if (char === "[") {
            bracketDepth += 1;
        } else if (char === "]") {
            bracketDepth -= 1;
        }

        cursor += 1;
    }

    /** @type {string} - `contenido con las firmas ya unidas` */
    let result = source;

    //  -----  reescribir desde el final para conservar los índices anteriores  -----
    for (let index = ranges.length - 1; index >= 0; index -= 1) {
        /** @type {{ start: number, end: number }} - `rango de la firma` */
        const range = ranges[index];

        result =
            result.slice(0, range.start) +
            collapseSignatureText(result.slice(range.start, range.end)) +
            result.slice(range.end);
    }

    //  -----  devolver el contenido con las firmas en una sola línea  -----
    return result;
}

/**
 * -------------------------------------------------------
 * -----  `fixImportNamedBindings(content)`  -----
 * -------------------------------------------------------
 * Deja en una sola línea lo que hay entre las llaves de un import.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con los imports nombrados en una sola línea.
 */
function fixImportNamedBindings(content) {
    //  -----  juntar los nombres de cada import con llaves  -----
    return content.replace(
        /\b(import(?:\s+type)?\s*)\{([\s\S]*?)\}(\s*from\s*["'][^"']+["'])/g,
        (
            /** @type {string} */ _match,
            /** @type {string} */ prefix,
            /** @type {string} */ inner,
            /** @type {string} */ suffix,
        ) => {

            /** @type {string[]} - `nombres importados sin huecos ni coma final` */
            const names = inner
                .split(",")
                .map((part) => part.trim())
                .filter((part) => part !== "");

            //  -----  devolver el import con las llaves en una sola línea  -----
            return `${prefix}{ ${names.join(", ")} }${suffix}`;
        },
    );
}

/**
 * ----------------------------------------------------------
 * -----  `fixLeadingBlankInFunctions(source)`  -----
 * ----------------------------------------------------------
 * Deja un salto de línea después de la llave que abre cada función.
 * @param {string} source - Contenido del archivo.
 * @returns {string} - Contenido con el salto inicial de cada función.
 */
function fixLeadingBlankInFunctions(source) {
    /** @type {number[]} - `posiciones donde insertar el salto inicial` */
    const inserts = [];

    /** @type {number} - `índice de lectura` */
    let cursor = 0;

    /** @type {number} - `profundidad de paréntesis` */
    let parenDepth = 0;

    /** @type {number} - `profundidad de corchetes` */
    let bracketDepth = 0;

    /** @type {boolean} - `true dentro de un comentario de línea` */
    let inLineComment = false;

    /** @type {boolean} - `true dentro de un comentario de bloque` */
    let inBlockComment = false;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    /** @type {boolean} - `true si la siguiente llave abre el cuerpo de una flecha` */
    let expectArrowBrace = false;

    /** @type {boolean} - `true si la siguiente llave abre el cuerpo de un function` */
    let expectFunctionBrace = false;

    //  -----  recorrer el archivo buscando llaves de función  -----
    while (cursor < source.length) {
        /** @type {string} - `carácter actual` */
        const char = source[cursor];

        /** @type {string} - `carácter siguiente` */
        const nextChar = source[cursor + 1] ?? "";

        //  -----  comentario de línea  -----
        if (inLineComment) {
            //  -----  el salto de línea cierra el comentario  -----
            if (char === "\n") {
                inLineComment = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  comentario de bloque  -----
        if (inBlockComment) {
            //  -----  cerrar comentario de bloque  -----
            if (char === "*" && nextChar === "/") {
                inBlockComment = false;
                cursor += 2;
                continue;
            }

            cursor += 1;
            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
                cursor += 1;
                continue;
            }

            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
                cursor += 1;
                continue;
            }

            //  -----  cerrar plantilla  -----
            if (char === "`") {
                inTemplate = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  abrir comentario de línea  -----
        if (char === "/" && nextChar === "/") {
            inLineComment = true;
            cursor += 2;
            continue;
        }

        //  -----  abrir comentario de bloque  -----
        if (char === "/" && nextChar === "*") {
            inBlockComment = true;
            cursor += 2;
            continue;
        }

        //  -----  abrir cadena simple  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;
            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;
            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;
            continue;
        }

        //  -----  marcar el cuerpo de una función flecha  -----
        if (char === "=" && nextChar === ">") {
            expectArrowBrace = true;
            cursor += 2;
            continue;
        }

        //  -----  marcar el cuerpo de una función clásica  -----
        if (
            source.startsWith("function", cursor) &&
            !/[A-Za-z0-9_$]/.test(source[cursor - 1] ?? "") &&
            !/[A-Za-z0-9_$]/.test(source[cursor + 8] ?? "")
        ) {
            expectFunctionBrace = true;
            cursor += 8;
            continue;
        }

        //  -----  llave que puede abrir un cuerpo de función  -----
        if (char === "{") {
            /** @type {boolean} - `true si esta llave abre el cuerpo de una función` */
            const opensFunction =
                expectArrowBrace ||
                (expectFunctionBrace && parenDepth === 0 && bracketDepth === 0);

            //  -----  la flecha no iba seguida de un bloque  -----
            if (!opensFunction && expectArrowBrace) {
                expectArrowBrace = false;
            }

            //  -----  consumir la llave de la función clásica  -----
            if (opensFunction && expectFunctionBrace) {
                expectFunctionBrace = false;
            }

            //  -----  consumir la llave de la flecha  -----
            if (opensFunction && expectArrowBrace) {
                expectArrowBrace = false;
            }

            //  -----  insertar el salto si el cuerpo ya tiene instrucciones  -----
            if (opensFunction) {
                /** @type {number} - `primer carácter tras la llave` */
                let afterBrace = cursor + 1;

                //  -----  ignorar espacios en la misma línea  -----
                while (
                    source[afterBrace] === " " ||
                    source[afterBrace] === "\t"
                ) {
                    afterBrace += 1;
                }

                //  -----  el cuerpo está en las líneas siguientes  -----
                if (source[afterBrace] === "\n") {
                    /** @type {number} - `primer carácter de la línea siguiente` */
                    let nextLine = afterBrace + 1;

                    //  -----  ignorar la indentación de esa línea  -----
                    while (
                        source[nextLine] === " " ||
                        source[nextLine] === "\t"
                    ) {
                        nextLine += 1;
                    }

                    //  -----  añadir el salto solo si falta y el cuerpo no está vacío  -----
                    if (source[nextLine] !== "\n" && source[nextLine] !== "}") {
                        inserts.push(afterBrace + 1);
                    }
                }
            }

            cursor += 1;
            continue;
        }

        //  -----  un token distinto de la llave anula la flecha pendiente  -----
        if (!/\s/.test(char) && expectArrowBrace) {
            expectArrowBrace = false;
        }

        //  -----  abrir paréntesis  -----
        if (char === "(") {
            parenDepth += 1;
        }
        //  -----  cerrar paréntesis  -----
        else if (char === ")") {
            parenDepth -= 1;
        }
        //  -----  abrir corchete  -----
        else if (char === "[") {
            bracketDepth += 1;
        }
        //  -----  cerrar corchete  -----
        else if (char === "]") {
            bracketDepth -= 1;
        }

        cursor += 1;
    }

    /** @type {string} - `contenido con los saltos iniciales ya insertados` */
    let result = source;

    //  -----  insertar desde el final para conservar los índices anteriores  -----
    for (let index = inserts.length - 1; index >= 0; index -= 1) {
        /** @type {number} - `posición del salto a insertar` */
        const insertAt = inserts[index];

        result = result.slice(0, insertAt) + "\n" + result.slice(insertAt);
    }

    //  -----  devolver el contenido con el salto inicial de cada función  -----
    return result;
}

/**
 * ------------------------------------------------
 * -----  `fixTryCatchSpacing(content)`  -----
 * ------------------------------------------------
 * Separa el catch del cierre del try y deja un salto de línea después de esa llave.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con el catch separado y el salto posterior al try.
 */
function fixTryCatchSpacing(content) {
    /** @type {{ closeIndex: number, nextIndex: number, indent: string }[]} - `cierres de try a reescribir` */
    const rewrites = [];

    /** @type {number} - `índice de lectura` */
    let cursor = 0;

    /** @type {boolean} - `true dentro de un comentario de línea` */
    let inLineComment = false;

    /** @type {boolean} - `true dentro de un comentario de bloque` */
    let inBlockComment = false;

    /** @type {boolean} - `true dentro de una cadena simple` */
    let inSingle = false;

    /** @type {boolean} - `true dentro de una cadena doble` */
    let inDouble = false;

    /** @type {boolean} - `true dentro de una plantilla` */
    let inTemplate = false;

    /** @type {boolean} - `true si el carácter anterior escapa el actual` */
    let escaped = false;

    //  -----  recorrer el archivo buscando bloques try  -----
    while (cursor < content.length) {
        /** @type {string} - `carácter actual` */
        const char = content[cursor];

        /** @type {string} - `carácter siguiente` */
        const nextChar = content[cursor + 1] ?? "";

        //  -----  comentario de línea  -----
        if (inLineComment) {
            //  -----  el salto de línea cierra el comentario  -----
            if (char === "\n") {
                inLineComment = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  comentario de bloque  -----
        if (inBlockComment) {
            //  -----  cerrar comentario de bloque  -----
            if (char === "*" && nextChar === "/") {
                inBlockComment = false;
                cursor += 2;
                continue;
            }

            cursor += 1;
            continue;
        }

        //  -----  cadena simple  -----
        if (inSingle) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena simple  -----
            else if (char === "'") {
                inSingle = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  cadena doble  -----
        if (inDouble) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
            }
            //  -----  marcar escape  -----
            else if (char === "\\") {
                escaped = true;
            }
            //  -----  cerrar cadena doble  -----
            else if (char === '"') {
                inDouble = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  plantilla  -----
        if (inTemplate) {
            //  -----  consumir escape  -----
            if (escaped) {
                escaped = false;
                cursor += 1;
                continue;
            }

            //  -----  marcar escape  -----
            if (char === "\\") {
                escaped = true;
                cursor += 1;
                continue;
            }

            //  -----  cerrar plantilla  -----
            if (char === "`") {
                inTemplate = false;
            }

            cursor += 1;
            continue;
        }

        //  -----  abrir comentario de línea  -----
        if (char === "/" && nextChar === "/") {
            inLineComment = true;
            cursor += 2;
            continue;
        }

        //  -----  abrir comentario de bloque  -----
        if (char === "/" && nextChar === "*") {
            inBlockComment = true;
            cursor += 2;
            continue;
        }

        //  -----  abrir cadena simple  -----
        if (char === "'") {
            inSingle = true;
            cursor += 1;
            continue;
        }

        //  -----  abrir cadena doble  -----
        if (char === '"') {
            inDouble = true;
            cursor += 1;
            continue;
        }

        //  -----  abrir plantilla  -----
        if (char === "`") {
            inTemplate = true;
            cursor += 1;
            continue;
        }

        //  -----  localizar la palabra try  -----
        if (
            content.startsWith("try", cursor) &&
            !/[A-Za-z0-9_$]/.test(content[cursor - 1] ?? "") &&
            !/[A-Za-z0-9_$]/.test(content[cursor + 3] ?? "")
        ) {
            /** @type {number} - `llave que abre el try` */
            const openBrace = skipSpaceAndComments(content, cursor + 3);

            //  -----  el try no abre un bloque  -----
            if (content[openBrace] !== "{") {
                cursor += 3;
                continue;
            }

            /** @type {number} - `llave que cierra el try` */
            const closeBrace = skipBalanced(content, openBrace, "{", "}") - 1;

            /** @type {number} - `inicio de la línea del cierre` */
            const lineStart = content.lastIndexOf("\n", closeBrace - 1) + 1;

            /** @type {string} - `sangría de la llave de cierre` */
            const indent =
                content.slice(lineStart, closeBrace).match(/^\s*/)?.[0] ?? "";

            /** @type {number} - `primer carácter útil después del cierre` */
            let nextIndex = closeBrace + 1;

            //  -----  saltar espacios y saltos entre el cierre y lo siguiente  -----
            while (
                nextIndex < content.length &&
                /\s/.test(content[nextIndex])
            ) {
                nextIndex += 1;
            }

            rewrites.push({
                closeIndex: closeBrace,
                nextIndex,
                indent,
            });

            cursor = closeBrace + 1;
            continue;
        }

        cursor += 1;
    }

    /** @type {string} - `contenido con los try ya separados` */
    let result = content;

    //  -----  reescribir desde el final para conservar los índices anteriores  -----
    for (let index = rewrites.length - 1; index >= 0; index -= 1) {
        /** @type {{ closeIndex: number, nextIndex: number, indent: string }} - `cierre de try a normalizar` */
        const rewrite = rewrites[index];

        /** @type {string} - `texto que sigue al cierre del try` */
        const following = result.slice(rewrite.nextIndex);

        /** @type {boolean} - `true si hay que reponer la sangría de la línea siguiente` */
        const restoreIndent =
            following.startsWith("catch") ||
            following.startsWith("//") ||
            following.startsWith("/*");

        /** @type {string} - `cierre del try, salto y continuación` */
        const replacement = restoreIndent ? `}\n\n${rewrite.indent}` : `}\n\n`;

        result = result.slice(0, rewrite.closeIndex) + replacement + following;
    }

    //  -----  devolver el contenido con el catch separado del try  -----
    return result;
}

/**
 * ------------------------------------------------
 * -----  `liftCatchComments(content)`  -----
 * ------------------------------------------------
 * Sube el primer comentario del catch para que quede encima de esa cláusula.
 * Prettier mete ese comentario dentro del bloque; el estilo del proyecto lo deja arriba.
 * @param {string} content - Contenido del archivo.
 * @returns {string} - Contenido con el comentario del catch encima de la cláusula.
 */
function liftCatchComments(content) {
    /** @type {string[]} - `líneas del archivo` */
    const lines = content.split("\n");

    /** @type {string[]} - `líneas reescritas` */
    const rewritten = [];

    //  -----  recorrer cada línea buscando un catch  -----
    for (let index = 0; index < lines.length; index += 1) {
        /** @type {string} - `línea actual` */
        const line = lines[index];

        /** @type {RegExpMatchArray | null} - `catch con su sangría` */
        const catchMatch = line.match(/^(\s*)catch\b/);

        //  -----  si no es un catch, copiar la línea  -----
        if (!catchMatch) {
            //  -----  conservar la línea original  -----
            rewritten.push(line);
            continue;
        }

        /** @type {string} - `sangría del catch` */
        const indent = catchMatch[1];

        /** @type {string} - `línea siguiente al catch` */
        const nextLine = lines[index + 1] ?? "";

        /** @type {RegExpMatchArray | null} - `primer comentario dentro del catch` */
        const commentMatch = nextLine.match(/^\s*(\/\/\s+-----.*-----)\s*$/);

        /** @type {string} - `última línea no vacía ya reescrita` */
        const previousLine =
            [...rewritten].reverse().find((entry) => entry.trim() !== "") ?? "";

        //  -----  si el catch ya tiene un comentario encima, no mover otro  -----
        if (previousLine.trim().startsWith("//")) {
            //  -----  conservar el catch  -----
            rewritten.push(line);
            continue;
        }

        //  -----  si el catch no abre con un comentario de estilo, dejarlo igual  -----
        if (!commentMatch) {
            //  -----  conservar el catch sin comentario inicial  -----
            rewritten.push(line);
            continue;
        }

        //  -----  poner el comentario encima del catch  -----
        rewritten.push(`${indent}${commentMatch[1]}`);

        //  -----  conservar la cláusula catch  -----
        rewritten.push(line);

        //  -----  saltar el comentario que ya se subió  -----
        index += 1;
    }

    //  -----  devolver el contenido con los comentarios del catch arriba  -----
    return rewritten.join("\n");
}

/**
 * ----------------------------------------------------------
 * -----  `fixAstroStyleScriptSpacing(content)`  -----
 * ----------------------------------------------------------
 * Deja tres líneas en blanco encima de template, style y script, y un salto dentro de cada etiqueta.
 * @param {string} content - Contenido del archivo Astro o Vue.
 * @returns {string} - Contenido con el espaciado de template, style y script aplicado.
 */
function fixAstroStyleScriptSpacing(content) {
    /** - `líneas del archivo` */
    const lines = content.split("\n");

    /** - `líneas ya normalizadas` */
    const result = [];

    /** - `índice de lectura` */
    let index = 0;

    //  -----  recorrer el archivo buscando bloques template, style y script  -----
    while (index < lines.length) {
        /** - `apertura de template, style o script en su propia línea` */
        const openMatch = lines[index].match(
            /^([ \t]*)<(template|style|script)(\s[^>]*)?>\s*$/i,
        );

        //  -----  copiar cualquier línea que no abra template, style ni script  -----
        if (!openMatch) {
            result.push(lines[index]);
            index += 1;
            continue;
        }

        //  -----  quitar los saltos previos para reponer exactamente tres  -----
        while (result.length > 0 && result[result.length - 1].trim() === "") {
            result.pop();
        }

        //  -----  dejar tres líneas en blanco encima de la etiqueta  -----
        if (result.length > 0) {
            result.push("");
            result.push("");
            result.push("");
        }

        //  -----  conservar la etiqueta de apertura  -----
        result.push(lines[index]);
        index += 1;

        //  -----  omitir los saltos que ya hubiera justo después de abrir  -----
        while (index < lines.length && lines[index].trim() === "") {
            index += 1;
        }

        //  -----  dejar un salto de línea al abrir el bloque  -----
        result.push("");

        /** - `nombre de la etiqueta abierta` */
        const tagName = openMatch[2];

        /** - `cierre de la misma etiqueta en su propia línea` */
        const closePattern = new RegExp(`^[ \\t]*</${tagName}>\\s*$`, "i");

        /** - `cuerpo del bloque sin los saltos de los extremos` */
        const body = [];

        //  -----  copiar el cuerpo hasta la etiqueta de cierre  -----
        while (index < lines.length && !closePattern.test(lines[index])) {
            body.push(lines[index]);
            index += 1;
        }

        //  -----  quitar los saltos finales del cuerpo  -----
        while (body.length > 0 && body[body.length - 1].trim() === "") {
            body.pop();
        }

        //  -----  reponer el cuerpo ya recortado  -----
        result.push(...body);

        //  -----  dejar un salto de línea antes de cerrar el bloque  -----
        result.push("");

        //  -----  conservar la etiqueta de cierre si existe  -----
        if (index < lines.length) {
            result.push(lines[index]);
            index += 1;
        }
    }

    //  -----  reconstruir el archivo  -----
    return result.join("\n");
}

/**
 * -------------------------------------------------------------
 * -----  `fixLeadingBlankInDefineAction(source)`  -----
 * -------------------------------------------------------------
 * Deja un salto de línea después de la llave que abre cada defineAction.
 * @param {string} source - Contenido del archivo.
 * @returns {string} - Contenido con el salto inicial de cada defineAction.
 */
function fixLeadingBlankInDefineAction(source) {
    //  -----  insertar el salto solo si todavía falta  -----
    return source.replace(
        /(\bdefineAction\s*\(\s*\{)([ \t]*\n)(?![ \t]*\n)/g,
        "$1$2\n",
    );
}

/**
 * Aplica el estilo del proyecto sobre el contenido ya formateado por Prettier.
 *
 * @param {string} content
 * @param {string} filePath
 * @returns {string}
 */
function applyProjectStyle(content, filePath) {
    let formatted = content;
    formatted = fixBannerIndent(formatted);
    formatted = fixBlankAfterBanner(formatted);
    formatted = fixImportNamedBindings(formatted);
    formatted = fixDoubleBlankAfterImports(formatted);
    formatted = fixDoubleBlankBeforeExport(formatted);

    if (filePath.endsWith(".astro")) {
        formatted = fixAstroFrontmatterSpacing(formatted);
        //  -----  separar funciones dentro del frontmatter  -----
        formatted = formatted.replace(
            /^---\n([\s\S]*?)\n---\n/,
            (match, inner) => {

                /** - `frontmatter sin líneas en blanco en los extremos` */
                const body = inner.replace(/^\n+/, "").replace(/\n+$/, "");

                //  -----  reconstruir el frontmatter con el estilo de funciones  -----
                return `---\n\n${fixLeadingBlankInFunctions(fixFunctionSignatureLines(fixDeclarationSpacing(body)))}\n\n---\n`;
            },
        );
        formatted = fixAstroScriptDeclarationSpacing(formatted);

        //  -----  separar style y script con los saltos del componente  -----
        formatted = fixAstroStyleScriptSpacing(formatted);
    }
    //  -----  aplicar a Vue las mismas reglas de script y bloques que a Astro  -----
    else if (filePath.endsWith(".vue")) {
        //  -----  separar funciones dentro de las etiquetas script  -----
        formatted = fixAstroScriptDeclarationSpacing(formatted);

        //  -----  separar template, style y script con los saltos del componente  -----
        formatted = fixAstroStyleScriptSpacing(formatted);
    }
    //  -----  separar funciones en js, mjs y ts  -----
    else {
        formatted = fixLeadingBlankInFunctions(
            fixFunctionSignatureLines(fixDeclarationSpacing(formatted)),
        );
    }

    //  -----  separar el catch y dejar el salto después del cierre del try  -----
    formatted = fixTryCatchSpacing(formatted);

    //  -----  dejar el comentario del catch encima de la cláusula  -----
    formatted = liftCatchComments(formatted);

    //  -----  en los Server Actions, separar defineAction de su primera propiedad  -----
    if (filePath.endsWith(".action.ts") || filePath.endsWith(".actions.ts")) {
        formatted = fixLeadingBlankInDefineAction(formatted);
    }

    return formatted;
}

/**
 * Procesa un archivo si su contenido cambia tras el post-formateo.
 *
 * @param {string} filePath
 * @returns {boolean}
 */
function processFile(filePath) {
    const original = readFileSync(filePath, "utf8");
    const updated = applyProjectStyle(original, filePath);

    if (updated !== original) {
        writeFileSync(filePath, updated, "utf8");
        return true;
    }

    return false;
}

const files = collectFiles(ROOT);
let changedCount = 0;

for (const filePath of files) {
    if (processFile(filePath)) {
        changedCount += 1;
    }
}

console.log(`post-prettier-style: ${changedCount} archivo(s) actualizado(s).`);
