import React, { useState, useEffect, useRef } from "react";
import SignaturePad from "react-signature-canvas";
// import { AddressInput } from "./addressinput";

export const FormPreview = ({
  fields,
  setSelectedFieldId,
  deleteField,
  signatureRefs,
  setFormData,
  formData,
}) => {
  const [searchValue, setSearchValue] = useState("");
  const [highlightedField, setHighlightedField] = useState(null);
  const fieldRefs = useRef({});

  // show only the fields that match what’s typed
  useEffect(() => {
    if (!searchValue) {
      setHighlightedField(null);
      return;
    }

    const match = fields.find(
      (f) =>
        (f.label || "").toLowerCase().includes(searchValue.toLowerCase()) ||
        (f.type || "").toLowerCase().includes(searchValue.toLowerCase())
    );

    if (match) {
      setHighlightedField(match.id);
      fieldRefs.current[match.id]?.scrollIntoView({
        behavior: "smooth",
        block: "center",
      });
    } else {
      setHighlightedField(null);
    }
  }, [searchValue, fields]);

  return (
    <div className="bg-white rounded-xl shadow-md p-4">
      <h3 className="text-lg font-semibold mb-4 text-gray-700">Form Preview</h3>
      <input
        type="text"
        placeholder="Search fields..."
        value={searchValue}
        onChange={(e) => setSearchValue(e.target.value)}
        className="border border-gray-300 rounded-lg p-2 mb-4 w-full"
      />
      {fields.length === 0 ? (
        <p className="text-gray-500 text-sm">No fields added yet.</p>
      ) : (
        <form className="space-y-4">
          {fields.map((field) => (
            <div
              key={field.id}
              ref={(el) => (fieldRefs.current[field.id] = el)}
              className={`border rounded-lg p-4 relative transition ${
                highlightedField === field.id
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:shadow-sm"
              }`}
            >
              <label className="block font-medium text-gray-700">
                {field.label}
              </label>
              {field.type === "select" ? (
                <select className="w-full border border-gray-300 rounded-lg p-2 mt-1">
                  {field.options.map((opt, i) => (
                    <option key={i}>{opt}</option>
                  ))}
                </select>
              ) : field.type === "checkbox" ? (
                <div className="flex flex-col gap-2 mt-2">
                  {field.options.map((opt, index) => (
                    <label key={index} className="flex items-center gap-2">
                      <input type="checkbox" className="h-4 w-4" />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              ) : field.type === "money" ? (
                <div className="relative">
                  <span className="absolute left-2 top-3 text-gray-500">$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={formData[field.id] || ""}
                    onChange={(e) =>
                      setFormData({ ...formData, [field.id]: e.target.value })
                    }
                    placeholder={field.placeholder || "0.00"}
                    className="w-full pl-6 border border-gray-300 rounded-lg p-2 mt-1"
                  />
                </div>
              ) : field.type === "radio" ? (
                <div className="flex flex-col gap-2 mt-2">
                  {field.options.map((opt, idx) => (
                    <label key={idx} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={field.id}
                        value={opt.value || opt}
                      />
                      <span>{opt.label || opt}</span>
                    </label>
                  ))}
                </div>
              ) : field.type === "signature" ? (
                <div className="mt-2">
                  <p className="text-sm text-gray-500 mb-1">
                    (Signature field preview)
                  </p>

                  <SignaturePad
                    ref={(ref) => {
                      signatureRefs.current[field.id] = ref;
                    }}
                    canvasProps={{
                      className:
                        "border border-gray-300 rounded-lg w-full h-40 bg-white cursor-crosshair",
                    }}
                    onEnd={() => {
                      const ref = signatureRefs.current[field.id];
                      if (ref) {
                        const data = ref
                          .getTrimmedCanvas()
                          .toDataURL("image/png");
                        setFormData((prev) => ({
                          ...prev,
                          [field.id]: data,
                        }));
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const ref = signatureRefs.current[field.id];
                      if (ref) {
                        ref.clear();
                        setFormData((prev) => ({
                          ...prev,
                          [String(field.id)]: "",
                        }));
                      }
                    }}
                    className="text-sm text-gray-600 underline"
                  >
                    Clear Signature
                  </button>
                </div>
              ) : (
                // ) : field.type === "address" ? (
                //   <AddressInput
                //     value={field.value || ""}
                //     onChange={(val) =>
                //       setFormData((prev) => ({ ...prev, [field.id]: val }))
                //     }
                //   />
                <input
                  type={field.type}
                  placeholder={field.placeholder}
                  className="w-full border border-gray-300 rounded-lg p-2 mt-1 focus:ring focus:ring-blue-200"
                />
              )}

              <div>
                <button
                  type="button"
                  onClick={() => setSelectedFieldId(field.id)}
                  className="text-blue-500 hover:text-blue-600 shadow-sm p-1 rounded-md"
                >
                  update
                </button>
                <button
                  type="button"
                  onClick={() => deleteField(field.id)}
                  className="text-red-500 hover:text-red-600 shadow-sm p-1 rounded-md"
                >
                  delete
                </button>
              </div>
            </div>
          ))}
        </form>
      )}
    </div>
  );
};
