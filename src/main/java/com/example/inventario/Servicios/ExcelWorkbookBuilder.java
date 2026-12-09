package com.example.inventario.Servicios;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

/**
 * Generador ligero de archivos Excel reales (.xlsx / OOXML) sin dependencias externas pesadas.
 * Compatible con Microsoft Excel, LibreOffice Calc y Google Sheets.
 */
public final class ExcelWorkbookBuilder {

    private ExcelWorkbookBuilder() {}

    public static byte[] buildSingleSheet(String sheetName,
                                          String titulo,
                                          String subtitulo,
                                          List<String> headers,
                                          List<List<Object>> rows) {
        String safeSheet = sanitizeSheetName(sheetName);
        try (ByteArrayOutputStream baos = new ByteArrayOutputStream();
             ZipOutputStream zos = new ZipOutputStream(baos, StandardCharsets.UTF_8)) {

            writeEntry(zos, "[Content_Types].xml", contentTypesXml());
            writeEntry(zos, "_rels/.rels", relsXml());
            writeEntry(zos, "xl/workbook.xml", workbookXml(safeSheet));
            writeEntry(zos, "xl/_rels/workbook.xml.rels", workbookRelsXml());
            writeEntry(zos, "xl/styles.xml", stylesXml());
            writeEntry(zos, "xl/worksheets/sheet1.xml", worksheetXml(titulo, subtitulo, headers, rows));

            zos.finish();
            return baos.toByteArray();
        } catch (IOException e) {
            throw new IllegalStateException("Error al generar el libro Excel (.xlsx)", e);
        }
    }

    private static void writeEntry(ZipOutputStream zos, String name, String content) throws IOException {
        zos.putNextEntry(new ZipEntry(name));
        zos.write(content.getBytes(StandardCharsets.UTF_8));
        zos.closeEntry();
    }

    private static String sanitizeSheetName(String raw) {
        String cleaned = (raw == null || raw.isBlank()) ? "Reporte" : raw.replaceAll("[\\\\/?*\\[\\]:]", "");
        return cleaned.length() > 31 ? cleaned.substring(0, 31) : cleaned;
    }

    private static String contentTypesXml() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
                  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
                  <Default Extension="xml" ContentType="application/xml"/>
                  <Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>
                  <Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>
                  <Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>
                </Types>
                """;
    }

    private static String relsXml() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/>
                </Relationships>
                """;
    }

    private static String workbookXml(String sheetName) {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"
                          xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
                  <sheets>
                    <sheet name="%s" sheetId="1" r:id="rId1"/>
                  </sheets>
                </workbook>
                """.formatted(escapeXml(sheetName));
    }

    private static String workbookRelsXml() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
                  <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/>
                  <Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/>
                </Relationships>
                """;
    }

    private static String stylesXml() {
        return """
                <?xml version="1.0" encoding="UTF-8" standalone="yes"?>
                <styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
                  <fonts count="4">
                    <font><sz val="10"/><name val="Calibri"/></font>
                    <font><b/><sz val="13"/><color rgb="FF0F172A"/><name val="Calibri"/></font>
                    <font><sz val="9"/><color rgb="FF475569"/><name val="Calibri"/></font>
                    <font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font>
                  </fonts>
                  <fills count="3">
                    <fill><patternFill patternType="none"/></fill>
                    <fill><patternFill patternType="gray125"/></fill>
                    <fill><patternFill patternType="solid"><fgColor rgb="FF1D4ED8"/></patternFill></fill>
                  </fills>
                  <borders count="2">
                    <border><left/><right/><top/><bottom/><diagonal/></border>
                    <border>
                      <left style="thin"><color rgb="FFCBD5E1"/></left>
                      <right style="thin"><color rgb="FFCBD5E1"/></right>
                      <top style="thin"><color rgb="FFCBD5E1"/></top>
                      <bottom style="thin"><color rgb="FFCBD5E1"/></bottom>
                      <diagonal/>
                    </border>
                  </borders>
                  <cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
                  <cellXfs count="5">
                    <xf numFmtId="0" fontId="0" fillId="0" borderId="1" applyBorder="1"/>
                    <xf numFmtId="0" fontId="1" fillId="0" borderId="0" applyFont="1"/>
                    <xf numFmtId="0" fontId="2" fillId="0" borderId="0" applyFont="1"/>
                    <xf numFmtId="0" fontId="3" fillId="2" borderId="1" applyFont="1" applyFill="1" applyBorder="1"/>
                    <xf numFmtId="4" fontId="0" fillId="0" borderId="1" applyNumberFormat="1" applyBorder="1"/>
                  </cellXfs>
                </styleSheet>
                """;
    }

    private static String worksheetXml(String titulo,
                                       String subtitulo,
                                       List<String> headers,
                                       List<List<Object>> rows) {
        int colCount = headers.size();
        int[] widths = new int[colCount];
        for (int c = 0; c < colCount; c++) {
            widths[c] = Math.max(12, headers.get(c).length() + 4);
        }
        for (List<Object> row : rows) {
            for (int c = 0; c < Math.min(colCount, row.size()); c++) {
                String text = row.get(c) != null ? row.get(c).toString() : "";
                widths[c] = Math.min(48, Math.max(widths[c], text.length() + 3));
            }
        }

        StringBuilder sb = new StringBuilder();
        sb.append("<?xml version=\"1.0\" encoding=\"UTF-8\" standalone=\"yes\"?>");
        sb.append("<worksheet xmlns=\"http://schemas.openxmlformats.org/spreadsheetml/2006/main\">");
        sb.append("<cols>");
        for (int c = 0; c < colCount; c++) {
            sb.append("<col min=\"").append(c + 1).append("\" max=\"").append(c + 1)
                    .append("\" width=\"").append(widths[c]).append("\" customWidth=\"1\"/>");
        }
        sb.append("</cols>");
        sb.append("<sheetData>");

        // Fila 1: Titulo
        sb.append("<row r=\"1\"><c r=\"A1\" t=\"inlineStr\" s=\"1\"><is><t>")
                .append(escapeXml(titulo)).append("</t></is></c></row>");
        // Fila 2: Subtitulo
        sb.append("<row r=\"2\"><c r=\"A2\" t=\"inlineStr\" s=\"2\"><is><t>")
                .append(escapeXml(subtitulo)).append("</t></is></c></row>");

        // Fila 4: Cabeceras
        sb.append("<row r=\"4\">");
        for (int c = 0; c < colCount; c++) {
            String ref = colName(c) + "4";
            sb.append("<c r=\"").append(ref).append("\" t=\"inlineStr\" s=\"3\"><is><t>")
                    .append(escapeXml(headers.get(c))).append("</t></is></c>");
        }
        sb.append("</row>");

        // Filas de datos desde fila 5
        int rIdx = 5;
        for (List<Object> row : rows) {
            sb.append("<row r=\"").append(rIdx).append("\">");
            for (int c = 0; c < colCount; c++) {
                String ref = colName(c) + rIdx;
                Object val = c < row.size() ? row.get(c) : "";
                if (val instanceof Number || val instanceof BigDecimal) {
                    sb.append("<c r=\"").append(ref).append("\" s=\"4\"><v>")
                            .append(val.toString()).append("</v></c>");
                } else {
                    String txt = val != null ? val.toString() : "";
                    sb.append("<c r=\"").append(ref).append("\" t=\"inlineStr\" s=\"0\"><is><t>")
                            .append(escapeXml(txt)).append("</t></is></c>");
                }
            }
            sb.append("</row>");
            rIdx++;
        }

        sb.append("</sheetData></worksheet>");
        return sb.toString();
    }

    private static String colName(int index) {
        StringBuilder sb = new StringBuilder();
        int n = index;
        while (n >= 0) {
            sb.insert(0, (char) ('A' + (n % 26)));
            n = (n / 26) - 1;
        }
        return sb.toString();
    }

    private static String escapeXml(String s) {
        if (s == null) return "";
        return s.replace("&", "&amp;")
                .replace("<", "&lt;")
                .replace(">", "&gt;")
                .replace("\"", "&quot;")
                .replace("'", "&apos;");
    }
}
