const fs = require('fs');
const path = require('path');
const SimplePdfDocument = require('../../models/SimplePdfDocument');
const UserFilledData = require('../../models/UserFilledData');
const generateFinalPdf = require('../../utils/generateFinalPdf');

exports.getFull = async (req, res) => {
  try {
    const documentId = req.params.id;
    const document = await SimplePdfDocument.findById(documentId);
    if (!document)
      return res
        .status(404)
        .json({ status: "error", error: "Document not found" });

    const filePath = document.storedFilePath;
    if (!filePath || !fs.existsSync(filePath))
      return res
        .status(404)
        .json({ status: "error", error: "PDF file not found on server" });

    const fileUrl = `/uploads/${document.storedFilename}`;
    res.json({
      status: "success",
      data: {
        _id: document._id.toString(),
        originalFilename: document.originalFilename,
        fileSize: document.fileSize,
        uploadDate: document.uploadDate,
        processingTime: document.processingTime,
        status: document.status,
        metadata: document.metadata,
        content: document.content,
        formFields: document.formFields,
        pdfFileUrl: fileUrl,
      },
    });
  } catch (err) {
    console.error("Error fetching full document:", err);
    res.status(500).json({ status: "error", error: err.message });
  }
};

exports.getPdfDataFile = async (req, res) => {
  try {
    const filename = req.params.filename;
    const filePath = path.join(__dirname, "..", "..", "uploads", filename);
    if (!fs.existsSync(filePath))
      return res
        .status(404)
        .json({ status: "error", error: "Parsed data file not found" });
    const jsonData = fs.readFileSync(filePath, "utf8");
    const parsedData = JSON.parse(jsonData);
    res.json(parsedData);
  } catch (err) {
    res.status(500).json({
      status: "error",
      error: "Failed to read parsed data",
      details: err.message,
    });
  }
};

exports.getJson = async (req, res) => {
  try {
    const documentId = req.params.id;
    const document = await SimplePdfDocument.findById(documentId);
    if (!document)
      return res
        .status(404)
        .json({ status: "error", error: "Document not found in database" });

    const flattenedData = {
      _id: document._id.toString(),
      status: document.pdfData?.status || document.status,
      metadata: document.pdfData?.metadata || {},
      content: document.pdfData?.content || {},
      formFields: document.pdfData?.formFields || [],
      originalFilename: document.originalFilename,
      fileSize: document.fileSize,
      uploadDate: document.uploadDate
        ? document.uploadDate.toISOString()
        : null,
      processingTime: document.processingTime,
      createdAt: document.createdAt ? document.createdAt.toISOString() : null,
      updatedAt: document.updatedAt ? document.updatedAt.toISOString() : null,
    };
    res.json(flattenedData);
  } catch (err) {
    console.error("Error fetching document JSON:", err);
    res.status(500).json({
      status: "error",
      error: "Failed to fetch document JSON",
      details: err.message,
    });
  }
};

exports.getDocument = async (req, res) => {
  try {
    const documentId = req.params.id;
    const document = await SimplePdfDocument.findById(documentId);
    if (!document)
      return res
        .status(404)
        .json({ status: "error", error: "Document not found in database" });

    const formJson = await main(document.parsedData);
    const cleanData = {
      _id: document._id.toString(),
      status: document.status,
      formJson: formJson,
      metadata: document.metadata,
      content: document.content,
      formFields: document.formFields,
      originalFilename: document.originalFilename,
      fileSize: document.fileSize,
      uploadDate: document.uploadDate
        ? document.uploadDate.toISOString()
        : null,
      processingTime: document.processingTime,
      createdAt: document.createdAt ? document.createdAt.toISOString() : null,
      updatedAt: document.updatedAt ? document.updatedAt.toISOString() : null,
    };

    res.json({ status: "success", data: cleanData });
  } catch (err) {
    console.error("Error fetching document:", err);
    res.status(500).json({
      status: "error",
      error: "Failed to fetch document from database",
      details: err.message,
    });
  }
};

exports.getParsedText = async (req, res) => {
  try {
    const documentId = req.params.id;
    console.log(
      `Incoming request: GET /api/documents/${documentId}/parsed-text`
    );
    const document = await SimplePdfDocument.findById(documentId);
    if (!document)
      return res
        .status(404)
        .json({ status: "error", error: "Document not found" });

    let parsedData = document.parsedData;
    if (!parsedData) {
      const assembled = {
        metadata: document.metadata || {},
        content: document.content || {},
        formFields: document.formFields || [],
      };
      document.parsedData = JSON.stringify(assembled);
      await document.save();
      parsedData = document.parsedData;
    }

    if (typeof parsedData !== "string") {
      document.parsedData = JSON.stringify(parsedData);
      await document.save();
      parsedData = document.parsedData;
    }

    let parsedObj;
    try {
      parsedObj = JSON.parse(parsedData);
    } catch (err) {
      const wrapped = { rawText: String(parsedData) };
      document.parsedData = JSON.stringify(wrapped);
      await document.save();
      parsedObj = wrapped;
    }

    return res.json({ status: "success", documentId, parsedData: parsedObj });
  } catch (err) {
    console.error("Error in parsed-text endpoint:", err);
    return res.status(500).json({ status: "error", error: err.message });
  }
};

// let runAgent;

// async function getAgent() {
//   if (!runAgent) {
//     const mod = await import("../ai-agent/agent.js");
//     runAgent = mod.default;
//   }
//   return runAgent;
// }
const runAgent = require("../ai-agent/agent.js");


exports.editDocumentWithAI = async (req, res) => {
  try {
    const documentId = req.params.id;

     if (!documentId || documentId === "undefined") {
      return res.status(400).json({ error: "Document ID is required" });
    }

    // 1. Find the document
    const document = await SimplePdfDocument.findById(documentId);
    if (!document) {
      return res.status(404).json({ error: "Document not found" });
    }

    // 2. Parse the PDF data stored in the DB
    const parsedData = typeof document.parsedData === "string"
        ? JSON.parse(document.parsedData)
        : document.parsedData;

    console.log(" Sending data to AI Agent...");

    // 3. CALL THE AGENT and wait for the generated Form JSON
    const aiGeneratedForm = await runAgent(parsedData);

    // 4. Return the AI-GENERATED JSON to the UI
    return res.json({
      status: "success",
      data: aiGeneratedForm, 
    });
  } catch (err) {
    console.error("Edit Form Error:", err);
    return res.status(500).json({
      error: "Failed to load form",
      details: err.message,
    });
  }
};
// const generateFinalPdf = require('../utils/pdfGenerator'); // Path to your pdf-lib function

// exports.submitAndDownload = async (req, res) => {
//   try {
//     const documentId = req.params.id;
//     const { responses } = req.body; // The data from your React Form

//     // 1. Get the original document
//     const document = await SimplePdfDocument.findById(documentId);
//     if (!document) return res.status(404).json({ error: "Document not found" });

//     // 2. Prepare the parsedData (ensure it is an object)
//     let parsedData = typeof document.parsedData === 'string' 
//       ? JSON.parse(document.parsedData) 
//       : document.parsedData;

//     // 3. Optional: Save user data to your UserFilledData collection first
//     // await UserFilledData.create({ documentId, filledData: JSON.stringify(responses) });

//     // 4. Generate the PDF bytes using your utility
//     // userData in your utility expects an object of { key: value }
//     const pdfBytes = await generateFinalPdf(parsedData, responses);

//     // 5. Send the PDF as a downloadable file
//     res.setHeader('Content-Type', 'application/pdf');
//     res.setHeader('Content-Disposition', `attachment; filename=Generated_Report.pdf`);
    
//     return res.send(Buffer.from(pdfBytes));

//   } catch (err) {
//     console.error("PDF Submit Error:", err);
//     res.status(500).json({ status: "error", error: err.message });
//   }
// };

exports.getCombined = async (req, res) => {
  try {
    const documentId = req.params.id;
    const document = await SimplePdfDocument.findById(documentId);
    if (!document)
      return res
        .status(404)
        .json({ status: "error", error: "Document not found" });

    let parsedData = document.parsedData;
    if (!parsedData) {
      const assembled = {
        metadata: document.metadata || {},
        content: document.content || {},
        formFields: document.formFields || [],
      };
      document.parsedData = JSON.stringify(assembled);
      await document.save();
      parsedData = document.parsedData;
    }
    if (typeof parsedData !== "string") {
      document.parsedData = JSON.stringify(parsedData);
      await document.save();
      parsedData = document.parsedData;
    }
    let parsedObj;
    try {
      parsedObj = JSON.parse(parsedData);
    } catch (err) {
      const wrapped = { rawText: String(parsedData) };
      document.parsedData = JSON.stringify(wrapped);
      await document.save();
      parsedObj = wrapped;
    }

    const filledDocs = await UserFilledData.find({
      documentId: document._id,
    }).sort({ createdAt: -1 });
    const userFilled = filledDocs.map((fd) => {
      let value = fd.filledData;
      let parsedValue;
      try {
        parsedValue = JSON.parse(value);
      } catch (e) {
        parsedValue = { raw: String(value) };
      }
      return {
        id: fd._id.toString(),
        createdAt: fd.createdAt,
        filledData: parsedValue,
      };
    });

    return res.json({
      status: "success",
      documentId: document._id.toString(),
      parsedData: parsedObj,
      userFilled,
    });
  } catch (err) {
    console.error("Error fetching combined document data:", err);
    return res.status(500).json({ status: "error", error: err.message });
  }
};

exports.listDocuments = async (req, res) => {
  try {
    const { limit = 20, page = 1, status } = req.query;
    const skip = (page - 1) * limit;
    const filter = {};
    if (status) filter.status = status;
    const documents = await SimplePdfDocument.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit));
    const cleanDocuments = documents.map((doc) => ({
      _id: doc._id.toString(),
      status: doc.status,
      metadata: doc.metadata,
      content: doc.content,
      formFields: doc.formFields,
      originalFilename: doc.originalFilename,
      fileSize: doc.fileSize,
      uploadDate: doc.uploadDate ? doc.uploadDate.toISOString() : null,
      processingTime: doc.processingTime,
      createdAt: doc.createdAt ? doc.createdAt.toISOString() : null,
      updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : null,
    }));
    const total = await SimplePdfDocument.countDocuments(filter);
    res.json({
      status: "success",
      data: {
        documents: cleanDocuments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit),
        },
      },
    });
  } catch (err) {
    console.error("Error fetching documents list:", err);
    res.status(500).json({
      status: "error",
      error: "Failed to fetch documents list",
      details: err.message,
    });
  }
};

exports.searchDocuments = async (req, res) => {
  try {
    const filename = req.params.filename;
    const documents = await SimplePdfDocument.find({
      originalFilename: { $regex: filename, $options: "i" },
    });
    const cleanDocuments = documents.map((doc) => ({
      _id: doc._id.toString(),
      pdfData: doc.pdfData,
      originalFilename: doc.originalFilename,
      fileSize: doc.fileSize,
      uploadDate: doc.uploadDate ? doc.uploadDate.toISOString() : null,
      processingTime: doc.processingTime,
      status: doc.status,
      createdAt: doc.createdAt ? doc.createdAt.toISOString() : null,
      updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : null,
    }));
    res.json({
      status: "success",
      data: cleanDocuments,
      count: cleanDocuments.length,
    });
  } catch (err) {
    console.error("Error searching documents:", err);
    res.status(500).json({
      status: "error",
      error: "Failed to search documents",
      details: err.message,
    });
  }
};

exports.recentDocumentsCount = async (req, res) => {
  try {
    const count = parseInt(req.params.count) || 10;
    const documents = await SimplePdfDocument.find()
      .sort({ createdAt: -1 })
      .limit(count);
    const cleanDocuments = documents.map((doc) => ({
      _id: doc._id.toString(),
      pdfData: doc.pdfData,
      originalFilename: doc.originalFilename,
      fileSize: doc.fileSize,
      uploadDate: doc.uploadDate ? doc.uploadDate.toISOString() : null,
      processingTime: doc.processingTime,
      status: doc.status,
      createdAt: doc.createdAt ? doc.createdAt.toISOString() : null,
      updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : null,
    }));
    res.json({ status: "success", data: cleanDocuments });
  } catch (err) {
    console.error("Error fetching recent documents:", err);
    res.status(500).json({
      status: "error",
      error: "Failed to fetch recent documents",
      details: err.message,
    });
  }
};

exports.recentDocuments = async (req, res) => {
  try {
    const count = 10;
    const documents = await SimplePdfDocument.find()
      .sort({ createdAt: -1 })
      .limit(count);
    const cleanDocuments = documents.map((doc) => ({
      _id: doc._id.toString(),
      pdfData: doc.pdfData,
      originalFilename: doc.originalFilename,
      fileSize: doc.fileSize,
      uploadDate: doc.uploadDate ? doc.uploadDate.toISOString() : null,
      processingTime: doc.processingTime,
      status: doc.status,
      createdAt: doc.createdAt ? doc.createdAt.toISOString() : null,
      updatedAt: doc.updatedAt ? doc.updatedAt.toISOString() : null,
    }));
    res.json({ status: "success", data: cleanDocuments });
  } catch (err) {
    console.error("Error fetching recent documents:", err);
    res.status(500).json({
      status: "error",
      error: "Failed to fetch recent documents",
      details: err.message,
    });
  }
};

exports.deleteDocument = async (req, res) => {
  try {
    const documentId = req.params.id;
    const document = await SimplePdfDocument.findById(documentId);
    if (!document)
      return res
        .status(404)
        .json({ status: "error", error: "Document not found" });
    await SimplePdfDocument.findByIdAndDelete(documentId);
    res.json({ status: "success", message: "Document deleted successfully" });
  } catch (err) {
    console.error("Error deleting document:", err);
    res.status(500).json({
      status: "error",
      error: "Failed to delete document",
      details: err.message,
    });
  }
};


exports.getAllDocumentIds = async (req, res) => {
  try {
   
    const documents = await SimplePdfDocument.find({})
      .select("_id originalFilename uploadDate formSchema")
      .sort({ createdAt: -1 });

    res.status(200).json({
      status: "success",
      count: documents.length,
      data: documents,
    });
  } catch (err) {
    console.error("Error fetching document ID list:", err);
    res.status(500).json({
      status: "error",
      error: "Failed to fetch document list",
      details: err.message,
    });
  }
};

exports.downloadCombinedPdf = async (req, res) => {
  try {
    const documentId = req.params.id;
    
    const document = await SimplePdfDocument.findById(documentId);
    if (!document) return res.status(404).json({ status: 'error', error: 'Document not found' });

    // Ensure we have the path to the original template
    const templatePath = document.storedFilePath;
    if (!fs.existsSync(templatePath)) {
        return res.status(404).json({ error: 'Original template file not found on server' });
    }

    let parsedObj = {};
    try {
      if (typeof document.parsedData === 'string') {
        parsedObj = JSON.parse(document.parsedData);
      } else if (document.parsedData) {
        parsedObj = document.parsedData;
      } else {
        parsedObj = { metadata: document.metadata, content: document.content };
      }
    } catch (e) {
      parsedObj = {};
    }

    const latestUserData = await UserFilledData.findOne({ documentId: document._id })
      .sort({ createdAt: -1 });

    let userDataObj = {};
    if (latestUserData?.filledData) {
      try {
        userDataObj = typeof latestUserData.filledData === 'string'
            ? JSON.parse(latestUserData.filledData)
            : latestUserData.filledData;
      } catch {
        userDataObj = {};
      }
    }

    // PASS THE templatePath HERE
    const pdfBytes = await generateFinalPdf(parsedObj, userDataObj, templatePath);

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename=Filled_${document.originalFilename}`);
    res.send(Buffer.from(pdfBytes));

  } catch (err) {
    console.error('Error filling PDF:', err);
    res.status(500).json({ status: 'error', error: 'Failed to fill PDF', details: err.message });
  }
};

exports.createCombinedPdfPost = async (req, res) => {
  try {
    const { documentId, customUserData } = req.body;
    
    const document = await SimplePdfDocument.findById(documentId);
    if (!document) return res.status(404).json({ error: 'Document not found' });

    let parsedObj = {};
    if (document.parsedData) {
      parsedObj = typeof document.parsedData === 'string' 
        ? JSON.parse(document.parsedData) 
        : document.parsedData;
    }

   
    const pdfBytes = await generateFinalPdf(parsedObj, customUserData || {});

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=Generated_Report.pdf');
    res.send(Buffer.from(pdfBytes));

  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message });
  }
};

exports.downloadCombinedPdf = exports.downloadCombinedPdf;
