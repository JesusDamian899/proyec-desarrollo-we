package com.example.inventario.Servicios;

import com.lowagie.text.Document;
import com.lowagie.text.Element;
import com.lowagie.text.Font;
import com.lowagie.text.FontFactory;
import com.lowagie.text.PageSize;
import com.lowagie.text.Paragraph;
import com.lowagie.text.Phrase;
import com.lowagie.text.pdf.PdfPCell;
import com.lowagie.text.pdf.PdfPTable;
import com.lowagie.text.pdf.PdfWriter;

import java.awt.Color;
import java.io.ByteArrayOutputStream;
import java.util.List;

/**
 * Constructor reutilizable de tablas PDF corporativas con OpenPDF.
 */
public final class PdfReportBuilder {

    private static final Color COLOR_PRIMARIO = new Color(29, 78, 216);
    private static final Color COLOR_FONDO_ALT = new Color(248, 250, 252);
    private static final Color COLOR_BORDE = new Color(203, 213, 225);

    private PdfReportBuilder() {}

    public static byte[] buildTablePdf(String titulo,
                                       String subtitulo,
                                       List<String> headers,
                                       float[] widths,
                                       List<List<String>> rows) {
        try (ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            Document doc = new Document(PageSize.A4.rotate(), 28, 28, 32, 32);
            PdfWriter.getInstance(doc, out);
            doc.open();

            Font fontTitulo = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 14, new Color(15, 23, 42));
            Font fontSub = FontFactory.getFont(FontFactory.HELVETICA, 9, new Color(71, 85, 105));
            Font fontHeader = FontFactory.getFont(FontFactory.HELVETICA_BOLD, 9, Color.WHITE);
            Font fontCell = FontFactory.getFont(FontFactory.HELVETICA, 8.5f, new Color(15, 23, 42));

            Paragraph pTitulo = new Paragraph(titulo, fontTitulo);
            pTitulo.setSpacingAfter(4f);
            doc.add(pTitulo);

            Paragraph pSub = new Paragraph(subtitulo, fontSub);
            pSub.setSpacingAfter(12f);
            doc.add(pSub);

            PdfPTable table = new PdfPTable(widths);
            table.setWidthPercentage(100);
            table.setHeaderRows(1);

            for (String h : headers) {
                PdfPCell cell = new PdfPCell(new Phrase(h, fontHeader));
                cell.setBackgroundColor(COLOR_PRIMARIO);
                cell.setBorderColor(COLOR_PRIMARIO);
                cell.setPadding(6f);
                cell.setHorizontalAlignment(Element.ALIGN_LEFT);
                table.addCell(cell);
            }

            if (rows.isEmpty()) {
                PdfPCell empty = new PdfPCell(
                        new Phrase("No se encontraron registros para los criterios seleccionados.", fontSub));
                empty.setColspan(headers.size());
                empty.setPadding(10f);
                empty.setBorderColor(COLOR_BORDE);
                empty.setHorizontalAlignment(Element.ALIGN_CENTER);
                table.addCell(empty);
            } else {
                for (int i = 0; i < rows.size(); i++) {
                    List<String> row = rows.get(i);
                    Color bg = (i % 2 == 1) ? COLOR_FONDO_ALT : Color.WHITE;
                    for (String val : row) {
                        PdfPCell cell = new PdfPCell(new Phrase(val != null ? val : "", fontCell));
                        cell.setBackgroundColor(bg);
                        cell.setBorderColor(COLOR_BORDE);
                        cell.setPadding(5f);
                        table.addCell(cell);
                    }
                }
            }

            doc.add(table);
            doc.close();
            return out.toByteArray();
        } catch (Exception e) {
            throw new IllegalStateException("Error al generar el documento PDF", e);
        }
    }
}
