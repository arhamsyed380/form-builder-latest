// const getValidationRules = (field) => {
//     const rules = {};
//     if (field.required) rules.required = true;

//     return rules;
//   };
export const exportForm = (fields) => {
    const enrichedFields = fields.map((f) => ({
      ...f,
      // validationRules: getValidationRules(f),
    }));

    const json = JSON.stringify(enrichedFields, null, 2);
    const blob = new Blob([json], { type: "application/json" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "form-schema.json";
    link.click();
  };

