import React, { useState } from 'react';

const API_BASE_URL = 'http://localhost:4000'; 

const Home = () => {
  // --- STATE ---
  const [file, setFile] = useState(null);  //stores the uploaded file
  const [documentId, setDocumentId] = useState('');   //stores mongodb id
  
  // Upload State
  const [uploadStatus, setUploadStatus] = useState('idle'); // idle, uploading, success, error
  const [uploadResult, setUploadResult] = useState(null);
  
  // Inspect State
  const [inspectStatus, setInspectStatus] = useState('idle'); // idle, loading, success, error
  const [inspectData, setInspectData] = useState(null);

  // --- HANDLERS ---

  // 1. Upload Logic
  const handleUpload = async (e) => {
    e.preventDefault();
    if (!file) return;

    setUploadStatus('uploading');
    setUploadResult(null);

    const formData = new FormData();
    formData.append('pdf', file);

    try {
      const response = await fetch(`${API_BASE_URL}/upload`, {
        method: 'POST',
        body: formData,
      });
      const data = await response.json();

      if (response.ok && data.status === 'success') {
        setUploadStatus('success');
        setUploadResult(data);
        // Auto-fill the Document ID for the next section
        setDocumentId(data.documentId); 
      } else {
        throw new Error(data.error || 'Upload failed');
      }
    } catch (error) {
      setUploadStatus('error');
      setUploadResult(error.message);
    }
  };

  // 2. Fetch Parsed Data Logic
  const fetchParsedData = async () => {
    if (!documentId.trim()) {
      alert("Please enter a Document ID");
      return;
    }

    setInspectStatus('loading');
    setInspectData(null);

    try {
      // Calls: /api/documents/:id/parsed-text
      const response = await fetch(`${API_BASE_URL}/api/documents/${encodeURIComponent(documentId)}/parsed-text`);
      const data = await response.json();

      if (response.ok) {
        setInspectStatus('success');
        setInspectData(data);
      } else {
        throw new Error(data.error || 'Failed to fetch data');
      }
    } catch (error) {
      setInspectStatus('error');
      setInspectData(error.message);
    }
  };

  // --- RENDER ---
  return (
    <div className="min-h-screen bg-[#F5F6FA] p-6 font-sans text-slate-800">
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-slate-800"> PDF Parser & Analyzer</h1>
          <p className="text-slate-500 mt-2">Upload - Analyze - Inspect Data</p>
        </div>

        {/* SECTION 1: UPLOAD PDF */}
        <div className="bg-white rounded-xl shadow-md p-6 animate-fade-in">
          <h3 className="text-xl font-bold text-slate-800 border-b border-gray-100 pb-3 mb-6">
            1. Upload PDF
          </h3>

          <div className="border-2 border-dashed border-slate-300 bg-gray-50 rounded-xl p-8 text-center hover:bg-gray-100 hover:border-slate-500 transition-all duration-300">
            <form onSubmit={handleUpload}>
              <input 
                type="file" 
                accept="application/pdf"
                onChange={(e) => setFile(e.target.files[0])}
                required
                className="block w-full max-w-xs mx-auto mb-6 text-sm text-slate-500
                  file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0
                  file:text-sm file:font-semibold file:bg-blue-50 file:text-blue-700
                  hover:file:bg-blue-100 cursor-pointer"
              />
              
              <button 
                type="submit"
                disabled={uploadStatus === 'uploading' || !file}
                className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-8 rounded-lg transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {uploadStatus === 'uploading' ? ' Uploading...' : ' Upload & Parse PDF'}
              </button>
            </form>
          </div>

          {/* Upload Feedback */}
          {uploadStatus === 'success' && uploadResult && (
            <div className="mt-6 bg-emerald-50 border border-emerald-200 text-emerald-900 p-4 rounded-lg">
              <div className="font-bold flex items-center mb-2"> Upload Successful!</div>
              <div className="text-sm space-y-1">
                <p><strong>ID:</strong> {uploadResult.documentId}</p>
                <p><strong>File:</strong> {uploadResult.originalName}</p>
              </div>
            </div>
          )}

          {uploadStatus === 'error' && (
            <div className="mt-6 bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg">
               Upload Error: {uploadResult}
            </div>
          )}
        </div>

        {/* SECTION 2: INSPECT DATA */}
        <div className="bg-white rounded-xl shadow-md p-6 animate-slide-up">
          <h3 className="text-xl font-bold text-slate-800 border-b border-gray-100 pb-3 mb-4">
            2. Inspect Document Data
          </h3>
          <p className="text-slate-500 text-sm mb-4">
            Enter the Document ID to view parsed text.
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 mb-6">
            <input 
              type="text" 
              value={documentId}
              onChange={(e) => setDocumentId(e.target.value)}
              placeholder="Enter document ID (e.g. 64b...)" 
              className="flex-1 p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none transition-all"
            />
            <button 
              onClick={fetchParsedData}
              className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition-colors shadow-sm whitespace-nowrap"
            >
               Get Parsed Text
            </button>
          </div>

          {/* Inspect Results Area */}
          <div className="relative">
            {inspectStatus === 'loading' && (
              <div className="text-center py-8 text-slate-500 font-medium animate-pulse">
                ⏳ Fetching data from server...
              </div>
            )}

            {inspectStatus === 'error' && (
              <div className="bg-red-50 border border-red-200 text-red-800 p-4 rounded-lg">
                 Error: {typeof inspectData === 'string' ? inspectData : 'Unknown error'}
              </div>
            )}

            {inspectStatus === 'success' && inspectData && (
              <div className="bg-slate-900 rounded-lg overflow-hidden shadow-inner border border-slate-700">
                <div className="bg-slate-800 px-4 py-2 border-b border-slate-700 flex justify-between items-center">
                  <span className="text-gray-300 text-xs font-mono uppercase tracking-wider">
                     Parsed Text JSON
                  </span>
                  <span className="text-green-400 text-xs"> 200 OK</span>
                </div>
                <pre className="p-4 text-green-400 font-mono text-xs sm:text-sm overflow-x-auto whitespace-pre-wrap max-h-96">
                  {JSON.stringify(inspectData, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};

export default Home;