
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import { format, parseISO, isValid } from 'date-fns';
import { addFontAndSet } from './fonts/PTSans-Regular-normal';

/**
 * @fileOverview Professional Business PDF Design Protocol v5.0
 * Stylish design with double borders and formal institutional branding.
 */

const drawProfessionalFrame = (doc: jsPDF) => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    doc.setDrawColor(30, 41, 59); // Slate-800
    doc.setLineWidth(0.5);
    doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
    doc.setLineWidth(0.1);
    doc.rect(6, 6, pageWidth - 12, pageHeight - 12);
};

const addProfessionalHeader = (doc: jsPDF, title: string, subtitle: string = "National Vector Borne Disease Control Programme") => {
    const pageWidth = doc.internal.pageSize.getWidth();
    addFontAndSet(doc);
    
    doc.setFontSize(18).setFont('times', 'bold').setTextColor(30, 41, 59);
    doc.text("AYUSHMAN AROGYA MANDIR", pageWidth / 2, 15, { align: 'center' });
    
    doc.setFontSize(10).setFont('times', 'italic').setTextColor(100);
    doc.text(subtitle, pageWidth / 2, 21, { align: 'center' });
    
    doc.setFontSize(16).setFont('times', 'bold').setTextColor(0);
    doc.text(title.toUpperCase(), pageWidth / 2, 32, { align: 'center' });
    
    doc.setDrawColor(200);
    doc.line(15, 38, pageWidth - 15, 38);
};

const addSignatureBlock = (doc: jsPDF, y: number) => {
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const sigY = y > pageHeight - 40 ? pageHeight - 40 : y;

    doc.setFontSize(10).setFont('times', 'bold').setTextColor(30, 41, 59);
    doc.text("Signature of Staff", 25, sigY, { align: 'center' });
    doc.line(10, sigY - 5, 40, sigY - 5);

    doc.text("Signature of CHO", pageWidth / 2, sigY, { align: 'center' });
    doc.line(pageWidth / 2 - 15, sigY - 5, pageWidth / 2 + 15, sigY - 5);

    doc.text("Medical Officer", pageWidth - 25, sigY, { align: 'center' });
    doc.line(pageWidth - 40, sigY - 5, pageWidth - 10, sigY - 5);
};

export const generateBlankDenguePdf = (data?: any): string => {
    const doc = new jsPDF();
    drawProfessionalFrame(doc);
    addProfessionalHeader(doc, "Dengue Case Report Form");
    
    (doc as any).autoTable({
        startY: 45,
        margin: { left: 15, right: 15 },
        head: [['CATEGORY', 'CLINICAL INFORMATION']],
        body: [
            ['Patient Type', '☐ NEW CASE    ☐ OLD CASE'],
            ['Full Name', ''],
            ['Age / Gender', ''],
            ['Identification Date', ''],
            ['Residential Faliya', ''],
            ['Contact Number', ''],
            ['Dengue Test', '☐ NS1    ☐ IgM    ☐ IgG'],
            ['Symptoms', '☐ Fever  ☐ Headache  ☐ Pain behind eye  ☐ Joint Pain'],
            ['Treatment Location', '☐ HOME    ☐ HOSPITAL'],
            ['Operational Remarks', '\n\n'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], font: 'times', fontStyle: 'bold' },
        styles: { font: 'times', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    addSignatureBlock(doc, (doc as any).lastAutoTable.finalY + 30);
    return doc.output('datauristring');
};

export const generateBlankMalariaPdf = (data?: any): string => {
    const doc = new jsPDF();
    drawProfessionalFrame(doc);
    addProfessionalHeader(doc, "Malaria Case Report Form");
    
    (doc as any).autoTable({
        startY: 45,
        margin: { left: 15, right: 15 },
        head: [['DATA FIELD', 'REGISTRY INFORMATION']],
        body: [
            ['Patient Type', '☐ NEW CASE    ☐ OLD CASE'],
            ['Full Name', ''],
            ['Age / Gender', ''],
            ['Sample Collection Date', ''],
            ['Malaria Test Type', '☐ RDT    ☐ MICROSCOPY    ☐ OTHER'],
            ['Diagnosis Result', '☐ P. VIVAX    ☐ P. FALCIPARUM    ☐ MIXED'],
            ['First Dose Date', ''],
            ['Next Follow-up', ''],
            ['Remarks', '\n\n'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], font: 'times', fontStyle: 'bold' },
        styles: { font: 'times', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    addSignatureBlock(doc, (doc as any).lastAutoTable.finalY + 30);
    return doc.output('datauristring');
};

export const generateBlankFilariaPdf = (data?: any): string => {
    const doc = new jsPDF();
    drawProfessionalFrame(doc);
    addProfessionalHeader(doc, "Filaria Surveillance Form");
    
    (doc as any).autoTable({
        startY: 45,
        margin: { left: 15, right: 15 },
        head: [['FIELD NAME', 'SURVEILLANCE DATA']],
        body: [
            ['Patient Category', '☐ NEW CASE    ☐ OLD CASE'],
            ['Full Name', ''],
            ['Age / Gender', ''],
            ['NBS Collection Date', ''],
            ['Total Family Members', ''],
            ['Slide ID / Number', ''],
            ['Diagnosis Result', '☐ POSITIVE    ☐ NEGATIVE'],
            ['Follow-up Required', '☐ 6 MONTHS    ☐ 12 MONTHS'],
            ['Clinical Notes', '\n\n'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], font: 'times', fontStyle: 'bold' },
        styles: { font: 'times', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    addSignatureBlock(doc, (doc as any).lastAutoTable.finalY + 30);
    return doc.output('datauristring');
};

export const generateBlankLeprosyPdf = (data?: any): string => {
    const doc = new jsPDF();
    drawProfessionalFrame(doc);
    addProfessionalHeader(doc, "NLEP Case Report Form");
    
    (doc as any).autoTable({
        startY: 45,
        margin: { left: 15, right: 15 },
        head: [['REGISTRY ATTRIBUTE', 'DATA ENTRY']],
        body: [
            ['Registration No.', ''],
            ['Full Name', ''],
            ['Classification', '☐ PB (Paucibacillary)    ☐ MB (Multibacillary)'],
            ['Age Category', '☐ ADULT CASE    ☐ CHILD CASE'],
            ['Disability Grade', '☐ GRADE 0    ☐ GRADE 1    ☐ GRADE 2'],
            ['First Dose Date', ''],
            ['RFT Date (Planned)', ''],
            ['Leprosy Symptoms', ''],
            ['Contact Tracing', '☐ COMPLETED    ☐ PENDING'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], font: 'times', fontStyle: 'bold' },
        styles: { font: 'times', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    addSignatureBlock(doc, (doc as any).lastAutoTable.finalY + 30);
    return doc.output('datauristring');
};

export const generateBlankTbPdf = (data?: any): string => {
    const doc = new jsPDF();
    drawProfessionalFrame(doc);
    addProfessionalHeader(doc, "NTEP Surveillance Form");
    
    (doc as any).autoTable({
        startY: 45,
        margin: { left: 15, right: 15 },
        head: [['NTEP ATTRIBUTE', 'CLINICAL RECORD']],
        body: [
            ['Nikshay ID', ''],
            ['Full Name', ''],
            ['TB Classification', '☐ DSTB    ☐ DRTB'],
            ['Site of Disease', '☐ PULMONARY    ☐ EXTRA-PULMONARY'],
            ['Age / Gender', ''],
            ['Treatment Start Date', ''],
            ['IP / CP Phase', ''],
            ['TPT for Contacts', '☐ INITIATED    ☐ NOT APPLICABLE'],
            ['Nikshay Poshan Sync', '☐ ACTIVE    ☐ PENDING'],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], font: 'times', fontStyle: 'bold' },
        styles: { font: 'times', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    addSignatureBlock(doc, (doc as any).lastAutoTable.finalY + 30);
    return doc.output('datauristring');
};

export const generateBlankSnakeBitePdf = (data?: any): string => {
    const doc = new jsPDF();
    drawProfessionalFrame(doc);
    addProfessionalHeader(doc, "Snake Bite Emergency Report");
    
    (doc as any).autoTable({
        startY: 45,
        margin: { left: 15, right: 15 },
        head: [['EMERGENCY FIELD', 'INCIDENT DATA']],
        body: [
            ['Victim Name', ''],
            ['Age / Gender', ''],
            ['Incident Date/Time', ''],
            ['Snake Description', ''],
            ['Body Part Affected', ''],
            ['ASV Administration', '☐ YES    ☐ NO    UNITS: ______'],
            ['Current Status', '☐ STABLE    ☐ CRITICAL    ☐ REFERRED'],
            ['Hospital Referral', ''],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], font: 'times', fontStyle: 'bold' },
        styles: { font: 'times', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    addSignatureBlock(doc, (doc as any).lastAutoTable.finalY + 30);
    return doc.output('datauristring');
};

export const generateBlankDogBitePdf = (data?: any): string => {
    const doc = new jsPDF();
    drawProfessionalFrame(doc);
    addProfessionalHeader(doc, "Animal Bite Incident Form");
    
    (doc as any).autoTable({
        startY: 45,
        margin: { left: 15, right: 15 },
        head: [['INCIDENT FIELD', 'OFFICIAL RECORD']],
        body: [
            ['Victim Name', ''],
            ['Animal Type', '☐ DOG    ☐ CAT    ☐ OTHER: ______'],
            ['Injury Category', '☐ CAT I    ☐ CAT II    ☐ CAT III'],
            ['Incident Date', ''],
            ['ARV Dose 1 (0 Day)', ''],
            ['ARV Dose 2 (3 Day)', ''],
            ['ARV Dose 3 (7 Day)', ''],
            ['ARV Dose 4 (14 Day)', ''],
            ['ARV Dose 5 (28 Day)', ''],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], font: 'times', fontStyle: 'bold' },
        styles: { font: 'times', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    addSignatureBlock(doc, (doc as any).lastAutoTable.finalY + 30);
    return doc.output('datauristring');
};

export const generateBlankScorpionBitePdf = (data?: any): string => {
    const doc = new jsPDF();
    drawProfessionalFrame(doc);
    addProfessionalHeader(doc, "Scorpion Sting Report Form");
    
    (doc as any).autoTable({
        startY: 45,
        margin: { left: 15, right: 15 },
        head: [['REGISTRY FIELD', 'INCIDENT DATA']],
        body: [
            ['Patient Name', ''],
            ['Age / Gender', ''],
            ['Sting Date / Time', ''],
            ['Sting Location', ''],
            ['Symptoms Observed', ''],
            ['Treatment Provided', ''],
            ['Status at Discharge', ''],
        ],
        theme: 'grid',
        headStyles: { fillColor: [30, 41, 59], font: 'times', fontStyle: 'bold' },
        styles: { font: 'times', fontSize: 10, cellPadding: 4 },
        columnStyles: { 0: { fontStyle: 'bold', cellWidth: 50, fillColor: [245, 247, 250] } }
    });

    addSignatureBlock(doc, (doc as any).lastAutoTable.finalY + 30);
    return doc.output('datauristring');
};

export const generateBlankHepatitisCertPdf = (data?: any): string => {
    const doc = new jsPDF({ orientation: 'landscape' });
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    
    doc.setLineWidth(1.5);
    doc.rect(5, 5, pageWidth - 10, pageHeight - 10);
    doc.setLineWidth(0.2);
    doc.rect(8, 8, pageWidth - 16, pageHeight - 16);

    let y = 20;

    doc.setFontSize(12);
    doc.setFont("Times-Roman", "normal");
    doc.text("UT Administration Of Dadra & Nagar Haveli & Daman And Diu", pageWidth / 2, y, { align: 'center' });
    y += 6;
    doc.setFont("Times-Roman", "normal");
    doc.text("National Viral Hepatitis Control Program (NVHCP)", pageWidth / 2, y, { align: 'center' });
    y += 15;
    
    doc.setFont("Times-Bold", "bold");
    doc.setFontSize(36);
    doc.setTextColor(7, 96, 120);
    doc.text("Hepatitis B", pageWidth / 2, y, { align: 'center' });
    
    y += 10;
    
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(22);
    doc.setFont("Times-Roman", "normal");
    doc.text("Certificate of Vaccination", pageWidth / 2, y, { align: 'center' });
    y += 15;
    
    const patientInfoY = y;
    let currentY = patientInfoY;
    const fieldStartX = 20;
    const labelWidth = 45;
    const valueStartX = fieldStartX + labelWidth;

    doc.setFontSize(12);
    doc.setFont("Times-Roman", "bold");
    doc.text("Information", fieldStartX, currentY);
    doc.line(fieldStartX, currentY + 1, fieldStartX + 25, currentY + 1);
    
    currentY += 8;

    doc.setFontSize(11);
    doc.setFont("Times-Roman", "normal");

    doc.text('Registration No.:', fieldStartX, currentY);
    doc.text(` ${data?.regNo || ''}`, valueStartX, currentY);
    currentY += 8;
    doc.text('Name:', fieldStartX, currentY);
    doc.setFontSize(14);
    doc.setFont("Times-Roman", "bold");
    doc.text(` ${data?.name || ''}`, valueStartX, currentY);
    doc.setFontSize(11);
    doc.setFont("Times-Roman", "normal");
    currentY += 8;
    doc.text('Age:', fieldStartX, currentY);
    doc.text(data?.age ? ` ${data.age} years` : '', valueStartX, currentY);
    doc.text('Gender:', 85, currentY);
    doc.text(` ${data?.gender || ''}`, 100, currentY);
    currentY+= 8;
    doc.text('Address:', fieldStartX, currentY);
    doc.text(` ${data?.faliya || ''}`, valueStartX, currentY);
    currentY += 12;

    const tableStartX = 155;
    let rightSectionY = patientInfoY;
    const rightLabelWidth = 40;
    const rightValueStartX = tableStartX + rightLabelWidth;
    
    doc.text('AAM / HWC Name:', tableStartX, rightSectionY);
    doc.text(` ${data?.aamName || ''}`, rightValueStartX, rightSectionY);
    rightSectionY += 8;
    doc.text('PHC Name:', tableStartX, rightSectionY);
    doc.text(` ${data?.phcName || ''}`, rightValueStartX, rightSectionY);
    rightSectionY += 8;
    doc.text('Vaccinee:', tableStartX, rightSectionY);
    doc.text(` ${data?.vaccineeCategory || ''}`, rightValueStartX, rightSectionY);

    const vaccinationDetailsY = rightSectionY + 10;
    
    (doc as any).autoTable({
        startY: vaccinationDetailsY,
        head: [['Dose', 'Date', 'Vaccine Name', 'Health Facility Name']],
        body: [
            ['0 Dose', data?.dose0?.date ? format(new Date(data.dose0.date), 'dd-MM-yyyy') : '', 'Hepatitis B Vaccine', data?.dose0?.facility || ''],
            ['1st Dose', data?.dose1?.date ? format(new Date(data.dose1.date), 'dd-MM-yyyy') : '', 'Hepatitis B Vaccine', data?.dose1?.facility || ''],
            ['Booster Dose', data?.booster?.date ? format(new Date(data.booster.date), 'dd-MM-yyyy') : '', 'Hepatitis B Vaccine', data?.booster?.facility || ''],
        ],
        theme: 'grid',
        margin: { left: tableStartX, right: 20 },
        styles: { cellPadding: 2.5, fontSize: 10, halign: 'center', font: 'Times-Roman' },
        headStyles: { fillColor: [7, 96, 120], textColor: 255, fontStyle: 'bold' }
    });
    
    const infoBoxY = pageHeight - 75;
    doc.setDrawColor(150);
    doc.rect(20, infoBoxY, pageWidth - 40, 20, 'S');
    doc.setFontSize(12);
    doc.setFont("Times-Roman", "italic");
    const infoTextEn = "Hepatitis B is a viral infection that attacks the liver. The vaccine is safe and effective and is the best way to prevent this infection and its serious consequences, including liver cancer.\nPlease Keep This Record Card. Which Includes Medical Information About The HEPATITIS B Vaccine You Have Received.";
    doc.text(infoTextEn, pageWidth / 2, infoBoxY + 7, { align: 'center', maxWidth: pageWidth - 50 });

    const signatureY = pageHeight - 35;
    doc.line(25, signatureY, 85, signatureY);
    doc.text("(Signature of CHO)", 55, signatureY + 5, { align: 'center' });
    doc.line(190, signatureY, 250, signatureY);
    doc.text("(Signature of Vaccinator)", 220, signatureY + 5, { align: 'center' });

    return doc.output('datauristring');
};

export const generateBlankTable7Pdf = (): jsPDF => {
    const doc = new jsPDF({ orientation: 'p', unit: 'mm', format: 'a4' });
    addFontAndSet(doc);
    const pageWidth = doc.internal.pageSize.getWidth();
    const margin = 10;
    let y = margin;

    // Header
    doc.setFontSize(12);
    doc.setFont("times", "bold");
    doc.text("National Vector Borne Disease Control Programme", pageWidth / 2, y, { align: 'center' });
    y += 6;
    doc.setFontSize(10);
    doc.setFont("times", "italic");
    doc.text("Elimination of Lymphatic Filariasis", pageWidth / 2, y, { align: 'center' });
    y += 5;
    doc.text("National Guidelines on Transmission Assessment Survey", pageWidth / 2, y, { align: 'center' });
    y += 5;
    doc.setLineWidth(0.5);
    doc.line(margin, y, pageWidth - margin, y);
    y += 5;

    doc.setFontSize(10).setFont('times', 'bold');
    doc.text("Table-7", pageWidth - margin, y, { align: 'right' });
    y += 5;
    doc.text("PROFORMA FOR MOVEMENT HISTORY & DEC CONSUMPTION OF EACH ICT +VE CHILD", pageWidth / 2, y, { align: 'center' });
    y += 10;

    const basicInfo = [
        [`1. Name of the Student/Child: `],
        [`2. Name of School & Class/EA Identification: `],
        [`3. Address of the school/ Village or Ward: `],
        [`4. Father's Name (full): `],
        [`5. Age:          6. Sex (M/F/TG): `],
        [`7. Complete Present Address: `],
        [`8. Complete Permanent Address: `],
        [`9. Date of ICT Performed: `]
    ];
    (doc as any).autoTable({
        startY: y,
        body: basicInfo,
        theme: 'plain',
        styles: { fontSize: 9, cellPadding: 1.5, font: 'times' }
    });
    y = (doc as any).lastAutoTable.finalY + 5;

    doc.setFontSize(10).setFont("times", "bold");
    doc.text("10. Movement History of the Child since Birth", margin, y);
    y += 4;
    doc.setFontSize(8).setFont('times', 'italic');
    doc.text("(Information should be collected from mother or Father or any Adult Close Relation)", margin, y);
    y += 5;

    (doc as any).autoTable({
        startY: y,
        head: [['Sr. No', 'Name of Village/ town where Resided', 'Name of District & State/UT', 'Age from (in year & months)', 'Age to (in years & Months)']],
        body: Array(8).fill(0).map((_, i) => [i + 1, '', '', '', '']),
        theme: 'grid',
        styles: { fontSize: 8, font: 'times' },
        headStyles: { fontStyle: 'bold', fillColor: [30, 41, 59] }
    });
    y = (doc as any).lastAutoTable.finalY + 3;
    doc.setFontSize(8).setFont('times', 'normal').text("Note: if no Movement history is found, Please indicate \" None \"", margin, y);
    y += 8;

    doc.setFontSize(10).setFont("times", "bold");
    doc.text("11. Dates of consumption of DEC Tablets ( 2 Tablets Daily) in The Cells Below", margin, y);
    y += 5;
    (doc as any).autoTable({
        startY: y,
        body: [Array(12).fill('')],
        theme: 'grid',
        styles: { fontSize: 8, halign: 'center', font: 'times' }
    });
    
    return doc;
};
