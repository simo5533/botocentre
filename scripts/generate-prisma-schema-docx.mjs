/**
 * Génère docs/Modele-de-donnees-Prisma-Portail.docx (Word) à partir de prisma/schema.prisma
 * Usage : node scripts/generate-prisma-schema-docx.mjs
 */
import { readFileSync, mkdirSync } from "fs";
import { writeFile } from "fs/promises";
import { dirname, join } from "path";
import { fileURLToPath } from "url";
import {
  AlignmentType,
  BorderStyle,
  Document,
  HeadingLevel,
  Packer,
  Paragraph,
  ShadingType,
  Table,
  TableCell,
  TableRow,
  TextRun,
  WidthType,
} from "docx";

const __dirname = dirname(fileURLToPath(import.meta.url));
const root = join(__dirname, "..");
const schemaPath = join(root, "prisma", "schema.prisma");
const outDir = join(root, "docs");
const outFile = join(outDir, "Modele-de-donnees-Prisma-Portail.docx");

const PRIMITIVE =
  /^(String|Int|Boolean|Float|DateTime|Decimal|BigInt|Bytes|Json)(\[\])?\??$/;

function findMatchingBrace(src, openBraceIdx) {
  let depth = 0;
  for (let i = openBraceIdx; i < src.length; i++) {
    const c = src[i];
    if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) return i;
    }
  }
  return -1;
}

function parseModels(src) {
  const models = [];
  const re = /^model\s+(\w+)\s*\{/gm;
  let m;
  while ((m = re.exec(src)) !== null) {
    const modelName = m[1];
    const openIdx = src.indexOf("{", m.index);
    const closeIdx = findMatchingBrace(src, openIdx);
    if (closeIdx < 0) continue;
    const body = src.slice(openIdx + 1, closeIdx);
    const mapMatch = body.match(/@@map\("([^"]+)"\)/);
    const sqlTable = mapMatch ? mapMatch[1] : modelName;
    const columns = [];

    for (const rawLine of body.split("\n")) {
      const line = rawLine.replace(/\t/g, " ");
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("//")) continue;
      if (trimmed.startsWith("@@")) continue;
      if (trimmed.includes("@relation")) continue;

      const parts = trimmed.split(/\s+/).filter(Boolean);
      if (parts.length < 2) continue;
      const field = parts[0];
      if (field.startsWith("@@")) continue;

      const typeTok = parts[1];
      if (!PRIMITIVE.test(typeTok)) continue;
      columns.push([field, typeTok]);
    }

    models.push({ model: modelName, sql: sqlTable, columns });
  }
  return models.sort((a, b) => a.sql.localeCompare(b.sql, "fr"));
}

function cellPara(children, opts = {}) {
  return new Paragraph({
    spacing: { before: opts.before ?? 0, after: opts.after ?? 0 },
    alignment: opts.align,
    children,
  });
}

function headerRow() {
  return new TableRow({
    tableHeader: true,
    children: [
      new TableCell({
        width: { size: 38, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: "1A365D" },
        margins: { top: 100, bottom: 100, left: 160, right: 120 },
        children: [
          cellPara([new TextRun({ text: "Attribut", bold: true, color: "FFFFFF", size: 22, font: "Calibri" })]),
        ],
      }),
      new TableCell({
        width: { size: 62, type: WidthType.PERCENTAGE },
        shading: { type: ShadingType.CLEAR, fill: "1A365D" },
        margins: { top: 100, bottom: 100, left: 120, right: 160 },
        children: [
          cellPara([new TextRun({ text: "Type (Prisma)", bold: true, color: "FFFFFF", size: 22, font: "Calibri" })]),
        ],
      }),
    ],
  });
}

function dataRow(field, type, zebra) {
  const fill = zebra ? "F7FAFC" : "FFFFFF";
  return new TableRow({
    children: [
      new TableCell({
        shading: { type: ShadingType.CLEAR, fill },
        margins: { top: 60, bottom: 60, left: 160, right: 120 },
        children: [
          cellPara([new TextRun({ text: field, size: 20, font: "Calibri", color: "1A202C" })]),
        ],
      }),
      new TableCell({
        shading: { type: ShadingType.CLEAR, fill },
        margins: { top: 60, bottom: 60, left: 120, right: 160 },
        children: [
          cellPara([new TextRun({ text: type, size: 20, font: "Calibri", color: "4A5568" })]),
        ],
      }),
    ],
  });
}

function tableBlock(sql, model, columns) {
  const rows = [headerRow()];
  columns.forEach(([f, t], i) => rows.push(dataRow(f, t, i % 2 === 0)));

  return [
    new Paragraph({
      spacing: { before: 280, after: 80 },
      shading: { type: ShadingType.CLEAR, fill: "EBF4FF" },
      border: {
        left: { style: BorderStyle.SINGLE, size: 24, color: "2B6CB0" },
        top: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        bottom: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
        right: { style: BorderStyle.NONE, size: 0, color: "FFFFFF" },
      },
      indent: { left: 200 },
      children: [
        new TextRun({
          text: sql,
          bold: true,
          size: 26,
          font: "Calibri",
          color: "1A365D",
        }),
      ],
    }),
    new Paragraph({
      spacing: { after: 160 },
      children: [
        new TextRun({ text: "Entité Prisma : ", bold: true, size: 22, font: "Calibri", color: "2D3748" }),
        new TextRun({ text: model, size: 22, font: "Calibri", color: "2B6CB0" }),
      ],
    }),
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      columnWidths: [3600, 5400],
      borders: {
        top: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E0" },
        bottom: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E0" },
        left: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E0" },
        right: { style: BorderStyle.SINGLE, size: 1, color: "CBD5E0" },
        insideHorizontal: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
        insideVertical: { style: BorderStyle.SINGLE, size: 1, color: "E2E8F0" },
      },
      rows,
    }),
  ];
}

async function main() {
  const src = readFileSync(schemaPath, "utf8");
  const models = parseModels(src);

  const children = [
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        new TextRun({
          text: "Portail étudiant",
          bold: true,
          size: 56,
          font: "Calibri",
          color: "1A365D",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 80 },
      children: [
        new TextRun({
          text: "Modèle de données (Prisma / SQLite)",
          size: 32,
          font: "Calibri",
          color: "2B6CB0",
        }),
      ],
    }),
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 400 },
      children: [
        new TextRun({
          text: "Tables SQL, entités et attributs — généré depuis prisma/schema.prisma",
          italics: true,
          size: 22,
          font: "Calibri",
          color: "718096",
        }),
      ],
    }),
    new Paragraph({
      text: "Présentation",
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 120, after: 160 },
      thematicBreak: true,
    }),
    new Paragraph({
      spacing: { after: 200 },
      children: [
        new TextRun({
          text: "Ce document liste chaque table physique (nom ",
          size: 22,
          font: "Calibri",
        }),
        new TextRun({ text: "@@map", bold: true, size: 22, font: "Courier New" }),
        new TextRun({
          text: "), le modèle Prisma correspondant, puis tous les champs scalaires stockés en base (types Prisma). Les relations objet ne sont pas des colonnes supplémentaires : seules les clés étrangères ",
          size: 22,
          font: "Calibri",
        }),
        new TextRun({ text: "*Id", bold: true, size: 22, font: "Calibri" }),
        new TextRun({ text: " apparaissent dans les attributs.", size: 22, font: "Calibri" }),
      ],
    }),
    new Paragraph({
      spacing: { after: 320 },
      children: [
        new TextRun({ text: "Nombre de tables : ", bold: true, size: 22, font: "Calibri" }),
        new TextRun({ text: String(models.length), size: 22, font: "Calibri", color: "2B6CB0" }),
      ],
    }),
    new Paragraph({
      text: "Détail par table",
      heading: HeadingLevel.HEADING_1,
      spacing: { before: 120, after: 200 },
      thematicBreak: true,
    }),
  ];

  for (const { sql, model, columns } of models) {
    children.push(...tableBlock(sql, model, columns));
  }

  const doc = new Document({
    creator: "student-portal-app",
    title: "Modèle de données Prisma",
    description: "Schéma tables / attributs",
    styles: {
      default: { document: { run: { font: "Calibri", size: 22 } } },
    },
    sections: [
      {
        properties: {
          page: {
            margin: { top: 1440, right: 1440, bottom: 1440, left: 1440 },
          },
        },
        children,
      },
    ],
  });

  mkdirSync(outDir, { recursive: true });
  const buffer = await Packer.toBuffer(doc);
  await writeFile(outFile, buffer);
  // eslint-disable-next-line no-console
  console.log("Écrit :", outFile);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
