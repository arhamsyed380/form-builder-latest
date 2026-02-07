import React, { useState, useEffect, useRef } from "react";
import { string, z } from "zod";
import { buildZodSchema } from "./utils/validations";
import { exportForm } from "./utils/export";
import { fieldSchema } from "./utils/fieldschema";
import { FieldList } from "./components/fieldlist";
import { FormPreview } from "./components/formpreview";
import { FormOnly } from "./components/formonly";
import  axios  from 'axios';
import { useParams } from "react-router-dom";
// const API_BASE_URL = 'http://localhost:4000'; 

const App = () => {
  const {id} = useParams();
  const [fields, setFields] = useState([]);
  const [selectedFieldId, setSelectedFieldId] = useState(null);
  const [isLoaded, setIsLoaded] = useState(false);
  const [showFormOnly, setShowFormOnly] = useState(false);
  const [formData, setFormData] = useState({});
  const [formErrors, setFormErrors] = useState({});
  const [zodSchema, setZodSchema] = useState(null);


  const signatureRefs = useRef({});

  const selectedField = fields.find((f) => f.id === selectedFieldId) || null;

    const importJSON = (jsonInput) => {
  try {
    const parsed = typeof jsonInput === "string" ? JSON.parse(jsonInput) : jsonInput;

    if (!Array.isArray(parsed)) throw new Error("Imported JSON must be an array of fields");

    const clonedFields = parsed.map((f) => {
      const id = typeof f.id === "string" && /^\d+$/.test(f.id) ? Number(f.id) : f.id;

      return {
        id,
        type: f.type,
        label: f.label ?? `${f.type?.toUpperCase() || "FIELD"} FIELD`,
        placeholder: f.placeholder ?? "",
        required: !!f.required,
        options: Array.isArray(f.options) ? [...f.options] : [],
        value: f.value ?? "",   
        validation: {
          type: f.validation?.type ?? "",
          value: f.validation?.value ?? "",
          logic: f.validation?.logic ?? undefined,
          rules: Array.isArray(f.validation?.rules)
            ? f.validation.rules.map((r) => ({ type: r.type ?? "", value: r.value ?? "" }))
            : [],
          message: f.validation?.message ?? "",
        },
        conditional: {
          action: f.conditional?.action ?? "show",
          showWhen: {
            fieldId:
              f.conditional?.showWhen?.fieldId === undefined ||
              f.conditional?.showWhen?.fieldId === null
                ? null
                : typeof f.conditional.showWhen.fieldId === "string" &&
                  /^\d+$/.test(f.conditional.showWhen.fieldId)
                ? Number(f.conditional.showWhen.fieldId)
                : f.conditional.showWhen.fieldId,
            value: f.conditional?.showWhen?.value ?? "",
          },
        },
      };
    });

    // set fields
    setFields(clonedFields);

    // initialize formData
    const initialData = {};
    clonedFields.forEach((f) => {
      initialData[f.id] = f.type === "checkbox" ? [] : "";
    });
    setFormData(initialData);

    // select first field for settings panel
    setSelectedFieldId(clonedFields.length > 0 ? clonedFields[0].id : null);

    // clear previous errors
    setFormErrors({});

    // rebuild zod schema
    const newSchema = buildZodSchema(clonedFields);
    setZodSchema(newSchema);

    // persist to localStorage
    localStorage.setItem("formFields", JSON.stringify(clonedFields));
  } catch (err) {
    alert("Invalid JSON: " + (err.message || ""));
    console.error(err);
  }
};
// useEffect(() => {
//   fetch(`http://localhost:4000/api/documents/${id}/edit-form`)
//     .then(res => res.json())
//     .then(response => {
//       console.log("EDIT FORM RESPONSE:", response);

//       if (response.status === "success") {
//         console.log("IMPORTING ARRAY:", response.data);
//         importJSON(response.data); 
//       } else {
//         console.error("Backend error:", response);
//       }
//     })
//     .catch(err => console.error(err));
// }, [id]);
useEffect(() => {
   if (!id || id === "undefined") return;
  const controller = new AbortController(); 

  fetch(`http://localhost:4000/api/documents/${id}/edit-form`, {
    signal: controller.signal 
  })
    .then(res => res.json())
    .then(response => {
      if (response.status === "success") {
        importJSON(response.data);
      }
    })
    .catch(err => {
      if (err.name === 'AbortError') {
        // console.log('Fetch aborted');
         console.log('..');
      } else {
        console.error(err);
      }
    });
    

  return () => {
    controller.abort(); 
  };
}, [id]);


  useEffect(() => {
     if (id) {
   
    setIsLoaded(true);
    return;
  }
    const saved = localStorage.getItem("formFields");

    if (saved) {
      const parsed = JSON.parse(saved);
      setFields(parsed);
      const initialData = {};
      parsed.forEach((f) => {
        if (f.type === "checkbox") {
          initialData[f.id] = [];
        } else {
          initialData[f.id] = "";
        }
      });
      setFormData(initialData);
    }

    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem("formFields", JSON.stringify(fields));
    }
  }, [fields, isLoaded]);

  const clearAll = () => {
    setFields([]);
    setSelectedFieldId(null);
    localStorage.removeItem("formFields");
  };

  const addField = (type, label) => {
    const newField = {
      id: Date.now(),
      type,
      label: `${type.toUpperCase()} FIELD`,
      placeholder: "",
      required: false,
      options:
        type === "checkbox" || type === "select" || type === "radio"
          ? ["option 1", "option 2"]
          : [],
      conditional: {
        action: "show", // can be "show" or "hide"
        showWhen: {
          fieldId: "", // the field this depends on
          value: "", // the value that triggers it
        },
      },
      validation: { type: "", value: "" },
    };
    if (type === "email") {
    newField.validation = {
      type: "match",
      value: "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$", // email regex
      message: "Invalid email address",
    };
  }
    //    if (type === "address") {
    //   newField.placeholder = "Enter your address";
    //   newField.options = [];
    // }
    try {
      fieldSchema.parse(newField);
      setFields((prev) => [...prev, newField]);
      setSelectedFieldId(newField.id);
      setFormData((prev) => ({
        ...prev,
        [newField.id]: type === "checkbox" ? [] : "",
      }));
    } catch (err) {
      alert(" Invalid field: " + err.errors[0].message);
    }
  };

  const updateField = (id, key, value) => {
    setFields((prev) =>
      prev.map((f) => (f.id === id ? { ...f, [key]: value } : f))
    );
  };

  const deleteField = (id) => {
    setFields((prev) => prev.filter((f) => f.id !== id));
    setSelectedFieldId((cur) => (cur === id ? null : cur));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (fields.length === 0) {
      alert("please add atleast one feild");
      return;
    }
    const dynamicSchema = buildZodSchema(fields);

    try {
      const validated = dynamicSchema.parse(formData);
      alert("Form submitted successfully!");
      setFormErrors({});
    } catch (err) {
      if (err instanceof z.ZodError) {
        const errors = {};
        err.issues.forEach((issue) => {
          const fieldId = String(issue.path[0]);
          errors[fieldId] = issue.message;
        });
        setFormErrors(errors);
      } else {
        console.error("Non-Zod error caught:", err);
      }
    }
  };

  let placeholderInput = null;
  if (
    selectedField &&
    (selectedField.type === "text" ||
      selectedField.type === "email" ||
      selectedField.type === "number" ||
      selectedField.type === "select" ||
      selectedField.type === "password" ||
      selectedField.type === "money")
  ) {
    placeholderInput = ( 
      <div>
        <label className="block text-sm text-gray-600 mb-1">Placeholder</label>
        <input
          type="text"
          value={selectedField.placeholder}
          onChange={(e) =>
            updateField(selectedField.id, "placeholder", e.target.value)
          }
          className="border p-2 rounded w-full"
        />
      </div>
    );
  }

  return (
    <>
      <div className="min-h-screen bg-gray-100 flex flex-col items-center p-6">
        <h1 className="text-3xl font-bold mb-6">Hehe Dynamic Form Builder</h1>
        {!showFormOnly && (
          <button
            onClick={() => setShowFormOnly(true)}
            className="bg-green-500 hover:bg-green-600 text-white font-medium py-2 px-4 rounded-lg mb-4"
          >
            Preview Form
          </button>
        )}
        {showFormOnly && (
          <button
            onClick={() => setShowFormOnly(false)}
            className="bg-gray-500 hover:bg-gray-600 text-white font-medium py-2 px-4 rounded-lg mb-4"
          >
            Show Builder
          </button>
        )}
        {!showFormOnly ? (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 w-full max-w-6xl">
            <FieldList
              addField={addField}
              clearAll={clearAll}
              exportForm={exportForm}
              fields={fields}
              importJSON={importJSON}
              id={id}
            />
            <FormPreview
              fields={fields}
              formData={formData}
              setSelectedFieldId={setSelectedFieldId}
              deleteField={deleteField}
              signatureRefs={signatureRefs}
              setFormData={setFormData}
            />
            <div className="bg-white rounded-xl shadow-md p-4">
              <h3 className="text-lg font-semibold mb-4 text-gray-700">
                Field Settings
              </h3>
              {selectedField ? (
                <div className="space-y-4">
                  <h2 className="font-semibold text-lg mb-2">Field Settings</h2>

                  <div>
                    <label className="block text-sm text-gray-600 mb-1">
                      Label
                    </label>
                    <input
                      type="text"
                      value={selectedField.label}
                      onChange={(e) =>
                        updateField(selectedField.id, "label", e.target.value)
                      }
                      className="border p-2 rounded w-full"
                    />
                  </div>

                  <div>{placeholderInput}</div>

                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={selectedField.required}
                      onChange={(e) =>
                        updateField(
                          selectedField.id,
                          "required",
                          e.target.checked
                        )
                      }
                    />
                    Required
                  </label>

                  <div className="mt-4 border-t pt-4">
                    <h4 className="font-semibold text-gray-700 mb-2">
                      Conditional Logic
                    </h4>

                    {/* Action Type — Show or Hide */}
                    <label className="block text-sm text-gray-600 mb-1">
                      Action
                    </label>
                    <select
                      className="border rounded p-2 w-full mb-2"
                      value={selectedField.conditional?.action || "show"}
                      onChange={(e) => {
                        updateField(selectedField.id, "conditional", {
                          ...selectedField.conditional,
                          action: e.target.value, // "show" or "hide"
                        });
                      }}
                    >
                      <option value="show">Show this field when</option>
                      <option value="hide">Hide this field when</option>
                    </select>

                    {/* Select controlling field */}
                    <label className="block text-sm text-gray-600 mb-1">
                      {selectedField.conditional?.action === "hide"
                        ? "Hide when this field:"
                        : "Show when this field:"}
                    </label>
                    <select
                      className="border rounded p-2 w-full mb-2"
                      value={selectedField.conditional?.showWhen?.fieldId || ""}
                      onChange={(e) => {
                        const fieldId = e.target.value
                          ? Number(e.target.value)
                          : null;
                        updateField(selectedField.id, "conditional", {
                          ...selectedField.conditional,
                          showWhen: { fieldId, value: "" },
                        });
                      }}
                    >
                      <option value="">-- Select Field --</option>

                      {fields
                        .filter((f) => {
                          if (f.id === selectedField.id) return false;
                          if (
                            f.conditional?.showWhen?.fieldId ===
                            selectedField.id
                          )
                            return false;
                          return true;
                        })
                        .map((f) => (
                          <option key={f.id} value={f.id}>
                            {f.label}
                          </option>
                        ))}
                    </select>

                    {/* Value input */}
                    {selectedField.conditional?.showWhen?.fieldId && (
                      <input
                        type="text"
                        className="border rounded p-2 w-full"
                        placeholder="Enter value to trigger visibility"
                        value={selectedField.conditional?.showWhen?.value || ""}
                        onChange={(e) => {
                          const newVal = e.target.value;
                          updateField(selectedField.id, "conditional", {
                            ...selectedField.conditional,
                            showWhen: {
                              ...selectedField.conditional.showWhen,
                              value: newVal,
                            },
                          });
                        }}
                      />
                    )}
                  </div>

                  {/* Validation Settings */}
                  <div className="mt-4 border-t pt-4">
                    <h4 className="font-semibold text-gray-700 mb-2">
                      Validation
                    </h4>

                    {selectedField.type !== "checkbox" && (
                      <>
                        {/* Validation Mode */}
                        <label className="block text-sm text-gray-600 mb-1">
                          Validation Mode
                        </label>
                        <select
                          className="border rounded p-2 w-full mb-3"
                          value={selectedField.validation?.logic || "single"}
                          onChange={(e) => {
                            const logic = e.target.value;
                            if (logic === "single") {
                              updateField(selectedField.id, "validation", {
                                type: "",
                                value: "",
                                logic: undefined,
                              });
                            } else {
                              updateField(selectedField.id, "validation", {
                                logic,
                                rules: [
                                  { type: "", value: "" },
                                  { type: "", value: "" },
                                ],
                              });
                            }
                          }}
                        >
                          <option value="single">Single Rule</option>
                          <option value="AND">
                            AND (Both conditions true)
                          </option>
                          <option value="OR">OR (Any condition true)</option>
                        </select>

                        {/* SINGLE RULE */}
                        {!selectedField.validation?.logic && (
                          <>
                            <label className="block text-sm text-gray-600 mb-1">
                              Rule Type
                            </label>
                            <select
                              className="border rounded p-2 w-full mb-2"
                              value={selectedField.validation?.type || ""}
                              onChange={(e) =>
                                updateField(selectedField.id, "validation", {
                                  ...selectedField.validation,
                                  type: e.target.value,
                                })
                              }
                            >
                              <option value="">-- Select Validation --</option>
                              <option value="min">Min</option>
                              <option value="max">Max</option>
                              <option value="greater than">Greater Than</option>
                              <option value="less than">Less Than</option>
                              <option value="equals to">Equals To</option>
                              <option value="includes">Includes</option>
                              <option value="match">Matches (Regex)</option>
                            </select>

                            {selectedField.validation?.type && (
                              <>
                                <label className="block text-sm text-gray-600 mb-1">
                                  Value
                                </label>
                                <input
                                  type="text"
                                  className="border rounded p-2 w-full"
                                  placeholder="Enter rule value"
                                  value={selectedField.validation?.value || ""}
                                  onChange={(e) =>
                                    updateField(
                                      selectedField.id,
                                      "validation",
                                      {
                                        ...selectedField.validation,
                                        value: e.target.value,
                                      }
                                    )
                                  }
                                />
                              </>
                            )}
                            <label className="block text-sm text-gray-600 mb-1">
                              Custom Error Message
                            </label>
                            <input
                              type="text"
                              placeholder="Enter custom error message"
                              value={selectedField.validation?.message || ""}
                              onChange={(e) =>
                                updateField(selectedField.id, "validation", {
                                  ...selectedField.validation,
                                  message: e.target.value,
                                })
                              }
                              className="border rounded p-2 w-full"
                            />
                          </>
                        )}

                        {/* AND / OR Mode */}
                        {selectedField.validation?.logic && (
                          <div className="mt-3 border p-3 rounded bg-gray-50">
                            <h5 className="font-medium text-gray-700 mb-2">
                              {selectedField.validation.logic} Conditions
                            </h5>

                            {selectedField.validation.rules?.map(
                              (rule, idx) => (
                                <div
                                  key={idx}
                                  className="flex flex-col sm:flex-row gap-2 mb-3"
                                >
                                  <div className="flex-1">
                                    <label className="text-sm text-gray-600">
                                      Rule {idx + 1}
                                    </label>
                                    <select
                                      className="border rounded p-2 w-full"
                                      value={rule.type}
                                      onChange={(e) => {
                                        const newRules = [
                                          ...selectedField.validation.rules,
                                        ];
                                        newRules[idx].type = e.target.value;
                                        updateField(
                                          selectedField.id,
                                          "validation",
                                          {
                                            ...selectedField.validation,
                                            rules: newRules,
                                          }
                                        );
                                      }}
                                    >
                                      <option value="">
                                        -- Select Validation --
                                      </option>
                                      {[
                                        "min",
                                        "max",
                                        "greater than",
                                        "less than",
                                        "equals to",
                                        "includes",
                                        "match",
                                      ].map((option) => (
                                        <option
                                          key={option}
                                          value={option}
                                          disabled={
                                            // disable if already used in another rule
                                            selectedField.validation.rules.some(
                                              (r, i) =>
                                                r.type === option && i !== idx
                                            )
                                          }
                                        >
                                          {option}
                                        </option>
                                      ))}
                                    </select>
                                  </div>

                                  <div className="flex-1">
                                    <label className="text-sm text-gray-600">
                                      Value
                                    </label>
                                    <input
                                      type="text"
                                      className="border rounded p-2 w-full"
                                      placeholder="Enter rule value"
                                      value={rule.value}
                                      onChange={(e) => {
                                        const newRules = [
                                          ...selectedField.validation.rules,
                                        ];
                                        newRules[idx].value = e.target.value;
                                        updateField(
                                          selectedField.id,
                                          "validation",
                                          {
                                            ...selectedField.validation,
                                            rules: newRules,
                                          }
                                        );
                                      }}
                                    />
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      const updatedRules =
                                        selectedField.validation.rules.filter(
                                          (_, i) => i !== idx
                                        );
                                      updateField(
                                        selectedField.id,
                                        "validation",
                                        {
                                          ...selectedField.validation,
                                          rules: updatedRules,
                                        }
                                      );
                                    }}
                                    className="text-red-500 text-sm hover:underline self-end"
                                  >
                                    Remove
                                  </button>
                                </div>
                              )
                            )}
                            {(() => {
                              const minRule =
                                selectedField.validation?.rules?.find(
                                  (r) => r.type === "min"
                                );
                              const maxRule =
                                selectedField.validation?.rules?.find(
                                  (r) => r.type === "max"
                                );

                              if (minRule && maxRule) {
                                const minVal = Number(minRule.value);
                                const maxVal = Number(maxRule.value);

                                if (
                                  !isNaN(minVal) &&
                                  !isNaN(maxVal) &&
                                  minRule.value !== "" &&
                                  maxRule.value !== "" &&
                                  minVal >= maxVal
                                ) {
                                  return (
                                    <p className="text-red-500 text-xs mt-2">
                                      Invalid range: Min ({minVal}) must be less
                                      than Max ({maxVal})
                                    </p>
                                  );
                                }
                              }
                              return null;
                            })()}

                            <button
                              type="button"
                              onClick={() => {
                                const newRule = { type: "", value: "" };
                                updateField(selectedField.id, "validation", {
                                  ...selectedField.validation,
                                  rules: [
                                    ...selectedField.validation.rules,
                                    newRule,
                                  ],
                                });
                              }}
                              className="mt-2 text-blue-600 hover:underline text-sm"
                            >
                              + Add Another Condition
                            </button>
                            <label className="block text-sm text-gray-600 mb-1">
                              Custom Error Message
                            </label>
                            <input
                              type="text"
                              placeholder="Enter custom error message"
                              value={selectedField.validation?.message || ""}
                              onChange={(e) =>
                                updateField(selectedField.id, "validation", {
                                  ...selectedField.validation,
                                  message: e.target.value,
                                })
                              }
                              className="border rounded p-2 w-full"
                            />
                          </div>
                        )}
                      </>
                    )}

                    {/* For checkbox fields */}
                    {selectedField.type === "checkbox" && (
                      <>
                        <label className="block text-sm text-gray-600 mb-1">
                          Select Checkbox Validation
                        </label>
                        <select
                          value={selectedField.validation?.type || ""}
                          onChange={(e) =>
                            updateField(selectedField.id, "validation", {
                              ...selectedField.validation,
                              type: e.target.value,
                            })
                          }
                          className="border rounded p-2 w-full mb-2"
                        >
                          <option value="">-- Select Validation --</option>
                          <option value="istrue">Must be checked</option>
                          <option value="isfalse">Must be unchecked</option>
                        </select>

                        <label className="block text-sm text-gray-600 mb-1">
                          Custom Error Message
                        </label>
                        <input
                          type="text"
                          placeholder="Enter custom error message"
                          value={selectedField.validation?.message || ""}
                          onChange={(e) =>
                            updateField(selectedField.id, "validation", {
                              ...selectedField.validation,
                              message: e.target.value,
                            })
                          }
                          className="border rounded p-2 w-full"
                        />
                      </>
                    )}
                  </div>

                  {(selectedField.type === "select" ||
                    selectedField.type === "checkbox" ||
                    selectedField.type === "radio") && (
                    <div>
                      <label className="block text-sm text-gray-600 mb-1">
                        Options
                      </label>

                      {selectedField.options.map((opt, i) => (
                        <div key={i} className="flex gap-2 mb-2">
                          <input
                            type="text"
                            value={opt}
                            onChange={(e) => {
                              const updated = [...selectedField.options];
                              updated[i] = e.target.value;
                              updateField(selectedField.id, "options", updated);
                            }}
                            className="border p-2 rounded w-full"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              const updated = selectedField.options.filter(
                                (_, idx) => idx !== i
                              );
                              updateField(selectedField.id, "options", updated);
                            }}
                            className="text-red-500"
                          >
                            ✕
                          </button>
                        </div>
                      ))}

                      <button
                        type="button"
                        onClick={() =>
                          updateField(selectedField.id, "options", [
                            ...selectedField.options,
                            "New Option",
                          ])
                        }
                        className="bg-blue-500 hover:bg-blue-600 text-white py-1 px-2 rounded text-sm"
                      >
                        + Add Option
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-gray-500 text-sm">
                  Click a field in the preview to edit it.
                </p>
              )}
            </div>
          </div>
        ) : (
          <FormOnly
            fields={fields}
            formData={formData}
            setFormData={setFormData}
            formErrors={formErrors}
            signatureRefs={signatureRefs}
            handleSubmit={handleSubmit}
          />
        )}
      </div>
    </>
  );
};

export default App;
