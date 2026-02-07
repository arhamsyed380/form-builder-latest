import React from "react";
import SignaturePad from "react-signature-canvas";

export const FormOnly = ({
  fields,
  formData,
  setFormData,
  formErrors,
  handleSubmit,
  signatureRefs,
}) => {
  return (
    <div className="w-full max-w-2xl p-6 shadow-md rounded-md bg-white">
      <h2 className="text-xl font-bold mb-4">Your Form</h2>
      
      <form className="space-y-4" onSubmit={handleSubmit}>
        {fields.map((field) => {
          // Conditional Logic Handling
          if (field.conditional?.showWhen) {
            const { action = "show", showWhen } = field.conditional;
            const targetField = fields.find(
              (f) => f.id === Number(showWhen.fieldId)
            );

            if (targetField) {
              const targetValue = formData[targetField.id];
              let conditionMatched = false;

              if (targetField.type === "checkbox") {
                conditionMatched = Array.isArray(targetValue)
                  ? targetValue.includes(showWhen.value)
                  : false;
              } else {
                conditionMatched = targetValue === showWhen.value;
              }

              //  Handle show/hide logic
              if (action === "show" && !conditionMatched) return null;
              if (action === "hide" && conditionMatched) return null;
            }
          }

          return (
            <div
              key={field.id}
              className="border border-gray-200 rounded-lg p-4"
            >
              <label className="block font-medium text-gray-700">
                {field.label}
              </label>
              {field.type === "select" ? (
                <select
                  value={formData[String(field.id)] || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      [String(field.id)]: e.target.value,
                    })
                  }
                  className={`w-full border rounded-lg p-2 mt-1 ${
                    formErrors[field.id] ? "border-red-500" : "border-gray-300"
                  }`}
                >
                  <option value=" ">{field.placeholder}</option>
                  {field.options.map((opt, i) => (
                    <option key={i} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              ) : field.type === "checkbox" ? (
                <div className="flex flex-col gap-2 mt-1">
                  {field.options.map((opt, i) => (
                    <label key={i} className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={formData[field.id]?.includes(opt) || false}
                        onChange={(e) => {
                          const current = formData[String(field.id)] || [];
                          const updated = e.target.checked
                            ? [...current, opt]
                            : current.filter((v) => v !== opt);
                          setFormData({
                            ...formData,
                            [String(field.id)]: updated,
                          });
                        }}
                      />
                      {opt}
                    </label>
                  ))}
                </div>
              ) : field.type === "radio" ? (
                <div className="flex flex-col gap-2 mt-1">
                  {field.options.map((opt, i) => (
                    <label key={i} className="flex items-center gap-2">
                      <input
                        type="radio"
                        name={field.id}
                        value={opt.value || opt}
                        checked={formData[field.id] === (opt.value || opt)}
                        onChange={(e) =>
                          setFormData({
                            ...formData,
                            [String(field.id)]: e.target.value,
                          })
                        }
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
                <input
                  type={field.type}
                  placeholder={field.placeholder}
                  value={formData[String(field.id)] || ""}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      [String(field.id)]: e.target.value,
                    })
                  }
                  className={`w-full border rounded-lg p-2 mt-1 ${
                    formErrors[String(field.id)]
                      ? "border-red-500"
                      : "border-gray-300"
                  }`}
                />
              )}

              {formErrors[String(field.id)] && (
                <p className="text-red-500 text-sm mt-1">
                  {formErrors[String(field.id)]}
                </p>
              )}
            </div>
          );
        })}

        <button
          type="submit"
          className="bg-blue-500 hover:bg-blue-600 text-white font-medium py-2 px-4 rounded-lg"
        >
          Submit
        </button>
      </form>
    </div>
  );
};
