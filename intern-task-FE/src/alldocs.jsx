import React, { useState } from "react";
import { Link } from "react-router-dom";

const API_BASE_URL = "http://localhost:4000";

const Alldocs = ({ onSelectId }) => {
  // --- STATE ---
  const [documents, setDocuments] = useState([]);
  const [status, setStatus] = useState("idle"); // idle, loading, success, error
  const [errorMessage, setErrorMessage] = useState("");

  // --- HANDLER: Fetch List ---

  const fetchDocuments = async () => {
    setStatus("loading");
    setErrorMessage("");

    try {
      const response = await fetch(`${API_BASE_URL}/api/documents/list-ids`);
      const data = await response.json();

      if (response.ok && data.status === "success") {
        setDocuments(data.data);
        setStatus("success");
      } else {
        throw new Error(data.error || "Failed to fetch list");
      }
    } catch (error) {
      setStatus("error");
      setErrorMessage(error.message);
    }
  };

  // --- HANDLER: Use ID ---
  // const handleUseId = (id) => {
  //   if (onSelectId) {
  //     onSelectId(id);
  //   } else {
  //     navigator.clipboard.writeText(id);
  //     alert(`ID ${id} copied to clipboard!`);
  //   }
  // };

  return (
    <div className="bg-white rounded-xl shadow-md p-6 font-sans text-slate-800 border border-gray-100 max-w-3xl mx-auto">
      {/* Header Section */}
      <div className="border-b border-gray-100 pb-3 mb-4 text-center">
        <h3 className="text-xl font-bold text-slate-800">All Documents</h3>
        <p className="text-slate-500 text-sm mt-1">
          Check what files are already in the database.
        </p>
      </div>
      <button
        onClick={fetchDocuments}
        disabled={status === "loading"}
        className="bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-5 rounded-lg transition-colors shadow-sm disabled:opacity-60 mb-4 flex items-center gap-2 mx-auto"
      >
        {status === "loading" ? (
          <span> Fetching...</span>
        ) : (
          <span> Refresh Document List</span>
        )}
      </button>

      {/* --- RESULTS AREA --- */}

      {/* Error State */}
      {status === "error" && (
        <div className="bg-red-50 border border-red-200 text-red-700 p-3 rounded-lg text-sm mb-4 text-center">
          Error: {errorMessage}
        </div>
      )}

      {/*  Success State - List Display */}
      {status === "success" && (
        <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 animate-fade-in">
          {documents.length === 0 ? (
            <p className="text-amber-700 bg-amber-50 p-3 rounded border border-amber-200 text-sm text-center">
              No documents found in database.
            </p>
          ) : (
            <>
              <p className="mb-3 text-sm font-semibold text-slate-700 text-center">
                Found {documents.length} documents:
              </p>

              <div className="space-y-2 max-h-80 overflow-y-auto pr-1 custom-scrollbar">
                {documents.map((doc) => (
                  <div
                    key={doc._id}
                    className="bg-white border border-gray-200 p-3 rounded-md flex justify-between items-center hover:shadow-sm transition-shadow group"
                  >
                    {/* Left: Metadata (Kept left-aligned for readability) */}
                    <div className="flex-1 min-w-0 pr-3 text-left">
                      <div className="font-mono text-red-700 font-bold text-xs sm:text-sm truncate">
                        {doc._id}
                      </div>
                      <div className="text-slate-500 text-xs mt-0.5 truncate">
                        {doc.originalFilename || "Unnamed File"}
                        <span className="text-slate-400 mx-1">•</span>
                        {doc.uploadDate
                          ? new Date(doc.uploadDate).toLocaleDateString()
                          : "N/A"}
                      </div>
                    </div>
                    <Link
                      to={`/update/` + doc._id}
                      type="button"
                      className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-1.5 px-3 rounded border border-slate-200 transition-colors whitespace-nowrap ml-2"
                    >
                      Edit
                    </Link>
                    {doc.formSchema && doc.formSchema.length > 0 && (
                      <Link
                        to={`/view-form/${doc._id}`}
                        className="text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium py-1.5 px-3 rounded border border-slate-200 transition-colors whitespace-nowrap ml-2"
                      >
                        View Form
                      </Link>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Alldocs;
