import React, { useState, useEffect, useRef } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { Loader2, ArrowLeft } from "lucide-react";
import SignaturePad from "react-signature-canvas";
import { z } from "zod"; // Import Zod
import { buildZodSchema } from "../utils/validations"; // Path to your buildZodSchema file

const ViewForm = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [fields, setFields] = useState([]);
  const [formData, setFormData] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const signatureRefs = useRef({});

  // 1. Fetch Schema from Database
  useEffect(() => {
    const fetchSchema = async () => {
      try {
        const response = await fetch(
          `http://localhost:4000/api/documents/${id}/schema`
        );
        const result = await response.json();

        if (result.status === "success") {
          const schema = result.formSchema || [];
          setFields(schema);

          // Initialize formData (Blank slate)
          const initialData = {};
          schema.forEach((f) => {
            initialData[String(f.id)] = f.type === "checkbox" ? [] : "";
          });
          setFormData(initialData);
        } else {
          throw new Error(result.error || "Failed to load form schema");
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchSchema();
  }, [id]);

  // 2. Real-time Input Handler
  const handleInputChange = (fieldId, value) => {
    setFormData((prev) => ({ ...prev, [String(fieldId)]: value }));

    // Clear error for this field as the user types
    if (formErrors[String(fieldId)]) {
      setFormErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[String(fieldId)];
        return newErrors;
      });
    }
  };

  // 3. Conditional Logic (Show/Hide)
  const isFieldVisible = (field) => {
    if (!field.conditional?.showWhen?.fieldId) return true;
    const { action = "show", showWhen } = field.conditional;
    const targetField = fields.find((f) => f.id === Number(showWhen.fieldId));

    if (targetField) {
      const targetValue = formData[String(targetField.id)];
      let conditionMatched = false;

      if (targetField.type === "checkbox") {
        conditionMatched = Array.isArray(targetValue)
          ? targetValue.includes(showWhen.value)
          : false;
      } else {
        conditionMatched = String(targetValue) === String(showWhen.value);
      }
      if (action === "show" && !conditionMatched) return false;
      if (action === "hide" && conditionMatched) return false;
    }
    return true;
  };

  // 4. Submit Handler using Zod
  const handleSubmit = (e) => {
    e.preventDefault();

    // Generate the Zod schema based on the loaded fields
    const dynamicSchema = buildZodSchema(fields);

    try {
      // Create a filtered data object containing only visible fields
      // This prevents validation errors for fields the user can't see
      const visibleData = {};
      fields.forEach((f) => {
        if (isFieldVisible(f)) {
          visibleData[String(f.id)] = formData[String(f.id)];
        }
      });

      // Validate data against Zod schema
      dynamicSchema.parse(visibleData);

      // If successful:
      console.log("VALIDATED SUBMISSION DATA:", visibleData);
      setFormErrors({});
      alert("Form submitted successfully!");
    } catch (err) {
      if (err instanceof z.ZodError) {
        const errors = {};
        err.issues.forEach((issue) => {
          const fieldId = String(issue.path[0]);
          errors[fieldId] = issue.message;
        });
        setFormErrors(errors);

        // Scroll to the first error
        const firstErrorId = Object.keys(errors)[0];
        document
          .getElementById(`field-${firstErrorId}`)
          ?.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }
  };

  if (loading)
    return (
      <div className="p-20 text-center">
        <Loader2 className="animate-spin inline mr-2 text-purple-500" />
        Loading...
      </div>
    );
  if (error)
    return (
      <div className="p-20 text-center text-red-500 font-bold">
        Error: {error}
      </div>
    );

  return (
    <div className="min-h-screen bg-gray-50 py-10 px-4">
      <div className="max-w-2xl mx-auto bg-white shadow-xl rounded-2xl overflow-hidden border border-gray-200">
        <div className="bg-purple-400 p-6 text-white flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold uppercase tracking-wide">
              Document Form
            </h1>
            <p className="text-xs opacity-80 mt-1 truncate max-w-[200px]">
              ID: {id}
            </p>
          </div>
          <button
            onClick={() => navigate(-1)}
            className="hover:bg-purple-500 p-2 rounded-full transition-colors"
          >
            <ArrowLeft className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {fields.map((field) => {
            if (!isFieldVisible(field)) return null;

            const fieldIdStr = String(field.id);
            const hasError = !!formErrors[fieldIdStr];

            return (
              <div
                key={field.id}
                id={`field-${field.id}`}
                className={`border rounded-lg p-4 transition-all ${
                  hasError
                    ? "border-red-500 bg-red-50/20"
                    : "border-gray-100 bg-gray-50/30"
                }`}
              >
                <label className="block font-semibold text-gray-700 mb-1">
                  {field.label}{" "}
                  {field.required && <span className="text-red-500">*</span>}
                </label>

                {field.type === "select" ? (
                  <select
                    value={formData[fieldIdStr] || ""}
                    onChange={(e) =>
                      handleInputChange(field.id, e.target.value)
                    }
                    className={`w-full border rounded-lg p-2.5 mt-1 outline-none focus:ring-2 focus:ring-purple-400 ${
                      hasError ? "border-red-500" : "border-gray-300"
                    }`}
                  >
                    <option value="">
                      {field.placeholder || "-- Select --"}
                    </option>
                    {field.options.map((opt, i) => (
                      <option key={i} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                ) : field.type === "checkbox" ? (
                  <div className="flex flex-col gap-2 mt-2">
                    {field.options.map((opt, i) => (
                      <label
                        key={i}
                        className="flex items-center gap-3 cursor-pointer text-sm text-gray-600"
                      >
                        <input
                          type="checkbox"
                        //   id={field.id}
                          checked={formData[fieldIdStr]?.includes(opt) || false}
                          onChange={(e) => {
                            const current = formData[fieldIdStr] || [];
                            const updated = e.target.checked
                              ? [...current, opt]
                              : current.filter((v) => v !== opt);
                            handleInputChange(field.id, updated);
                          }}
                          className="w-4 h-4 text-purple-500"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : field.type === "radio" ? (
                  <div className="flex flex-col gap-2 mt-2">
                    {field.options.map((opt, i) => (
                      <label
                        key={i}
                        className="flex items-center gap-3 cursor-pointer text-sm text-gray-600"
                      >
                        <input
                          type="radio"
                          name={fieldIdStr}
                          value={opt}
                          checked={formData[fieldIdStr] === opt}
                          onChange={(e) =>
                            handleInputChange(field.id, e.target.value)
                          }
                          className="w-4 h-4 text-purple-500"
                        />
                        {opt}
                      </label>
                    ))}
                  </div>
                ) : field.type === "signature" ? (
                  <div className="mt-2">
                    <SignaturePad
                      ref={(ref) => {
                        signatureRefs.current[field.id] = ref;
                      }}
                      canvasProps={{
                        className:
                          "border border-gray-300 rounded-lg w-full h-40 bg-white",
                      }}
                      onEnd={() => {
                        const data = signatureRefs.current[field.id]
                          .getTrimmedCanvas()
                          .toDataURL("image/png");
                        handleInputChange(field.id, data);
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => {
                        signatureRefs.current[field.id].clear();
                        handleInputChange(field.id, "");
                      }}
                      className="text-xs text-purple-600 font-bold underline mt-2"
                    >
                      Clear
                    </button>
                  </div>
                ) : (
                  <input
                    type={field.type === "money" ? "number" : field.type}
                    placeholder={field.placeholder}
                    value={formData[fieldIdStr] || ""}
                    onChange={(e) =>
                      handleInputChange(field.id, e.target.value)
                    }
                    className={`w-full border rounded-lg p-2.5 mt-1 outline-none focus:ring-2 focus:ring-purple-400 ${
                      hasError ? "border-red-500" : "border-gray-300"
                    }`}
                  />
                )}

                {/* ERROR MESSAGE DISPLAY */}
                {hasError && (
                  <p className="text-red-500 text-xs font-bold mt-2">
                    {formErrors[fieldIdStr]}
                  </p>
                )}
              </div>
            );
          })}

          <button
            type="submit"
            className="w-full bg-purple-400 hover:bg-purple-500 text-white font-black py-3.5 rounded-xl shadow-lg transition-all active:scale-95 uppercase tracking-widest mt-6"
          >
            Submit Application
          </button>
        </form>
      </div>
    </div>
  );
};

export default ViewForm;
