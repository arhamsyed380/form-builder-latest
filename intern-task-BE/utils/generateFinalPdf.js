const { PDFDocument } = require("pdf-lib");
const fs = require('fs');

module.exports = async function generateFinalPdf(parsedData, userData, templatePath) {
 
  const existingPdfBytes = fs.readFileSync(templatePath);
  const pdfDoc = await PDFDocument.load(existingPdfBytes);

  
  const form = pdfDoc.getForm();
  const fields = form.getFields();

  const dataToFill = { 
    ...(parsedData.content || {}), 
    ...(userData || {}) 
  };

  fields.forEach(field => {
    const fieldName = field.getName();
    const value = dataToFill[fieldName];

    if (value !== undefined && value !== null) {
      try {
        
        if (field.constructor.name === 'PDFTextField') {
          field.setText(String(value));
        } 
        else if (field.constructor.name === 'PDFCheckBox') {
          if (value === true || value === "Yes" || value === "true" || value === "X") {
            field.check();
          } else {
            field.uncheck();
          }
        }
      } catch (err) {
        console.warn(`Could not fill field ${fieldName}:`, err.message);
      }
    }
  });

  form.flatten(); 

  return await pdfDoc.save();
};

