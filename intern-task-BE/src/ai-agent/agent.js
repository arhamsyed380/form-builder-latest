require("dotenv/config");
const { Agent, run, tool } = require("@openai/agents");
const { z } = require("zod");

const allowedTypes = [
  "text",
  "email",
  "number",
  "select",
  "checkbox",
  "radio",
  "file",
  "signature",
  "password",
  "date",
  "time",
  "money",
  "switch",
];

const allowedValidationTypes = [
  "min",
  "max",
  "greater than",
  "less than",
  "equals to",
  "includes",
  "match",
  "present",
];

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function cleanLabel(rawName) {
  if (!rawName) return "Unnamed Field";

  let label = rawName
    .replace(/^F\[\d+\]\.P\d+\[\d+\]\./g, "") // Remove PDF object prefixes
    .replace(/_a\[\d+\]$/i, "") // Remove _A[0] or _a[0]
    .replace(/\[\d+\]/g, "") // Remove any remaining [0]
    .replace(/_a$/i, "") // Remove trailing _a or _A
    .replace(/_/g, " "); // Replace underscores with spaces

  // Split camelCase words (e.g., FullName -> Full Name)
  label = label.replace(/([a-z])([A-Z])/g, "$1 $2");

  // Capitalize every word
  label = label.replace(/\b\w/g, (c) => c.toUpperCase());

  return label.trim();
}

// async function detectType(fieldName, openai) {
//   const label = cleanLabel(fieldName).toLowerCase();
//   if (label.includes("email")) return "email";
//   if (
//     label.includes("phone") ||
//     label.includes("contact") ||
//     label.includes("mobile") ||
//     label.includes("number")
//   )
//     return "number";
//   if (label.includes("date")) return "date";
//   if (label.includes("password")) return "password";
//   if (label.includes("time")) return "time";
//   if (label.includes("amount") || label.includes("price")) return "money";
//   if (label.includes("gender")) return "select";
//   if (label.includes("file") || label.includes("upload")) return "file";
//   if (label.includes("sign")) return "signature";

//   // fallback to AI
//   try {
//     const prompt = `
// You are a form JSON generator.
// Suggest the best form input type for this field name:
// "${label}".
// Allowed types: text, email, number, select, checkbox, radio, file, signature, password, date, time, money, switch.
// Only return one of the allowed types.
// `;

//     const response = await openai.responses.create({
//       model: "gpt-4o-mini",
//       input: prompt,
//     });

//     const aiType = response.output_text?.trim()?.toLowerCase();
//     if (aiType && allowedTypes.includes(aiType)) return aiType;
//   } catch (err) {
//     console.log("AI detectType error:", err);
//   }
//   return "text";
// }
// async function detectValidationType(rawType, openai) {
//   if (!rawType) return "";

//   const type = rawType.toLowerCase();

//   if (type === "min" || type.includes("min")) return "min";
//   if (type === "max" || type.includes("max")) return "max";
//   if (type === "gt" || type.includes("greater")) return "greater than";
//   if (type === "lt" || type.includes("less")) return "less than";
//   if (type === "eq" || type.includes("equal")) return "equals to";
//   if (type.includes("include")) return "includes";
//   if (type.includes("match")) return "match";
//   if (type.includes("present") || type.includes("required")) return "present";

//   // fallback to AI
//   try {
//     const prompt = `
// You are a form validation mapping assistant.
// Allowed validation types: ${allowedValidationTypes.join(", ")}.
// Map this input to one of the allowed types: "${rawType}".
// Only respond with one of the allowed types.
// `;
//     const response = await openai.responses.create({
//       model: "gpt-4o-mini",
//       input: prompt,
//     });

//     const aiType = response.output_text?.trim()?.toLowerCase();
//     if (aiType && allowedValidationTypes.includes(aiType)) return aiType;
//   } catch (err) {
//     console.log("AI detectValidationType error:", err);
//   }

//   return ""; // fallback
// }

function detectType(fieldName) {
  const label = cleanLabel(fieldName).toLowerCase();
  if (label.includes("email")) return "email";
  if (
    label.includes("phone") ||
    label.includes("mobile") ||
    label.includes("contact")
  )
    return "number";
  if (label.includes("date")) return "date";
  if (label.includes("password")) return "password";
  if (label.includes("time")) return "time";
  if (
    label.includes("amount") ||
    label.includes("price") ||
    label.includes("remuneration") ||
    label.includes("premium")
  )
    return "money";
  if (label.includes("gender")) return "select";
  if (label.includes("file") || label.includes("upload")) return "file";
  if (label.includes("sign")) return "signature";
  return "text";
}

function detectValidationType(rawType) {
  if (!rawType) return "";
  const type = rawType.toLowerCase();
  if (type.includes("min")) return "min";
  if (type.includes("max")) return "max";
  if (type.includes("greater") || type === "gt") return "greater than";
  if (type.includes("less") || type === "lt") return "less than";
  if (type.includes("equal") || type === "eq") return "equals to";
  if (type.includes("include")) return "includes";
  if (type.includes("match") || type.includes("regex")) return "match";
  if (type.includes("present") || type.includes("required")) return "present";
  return "";
}

// Tool that generates full JSON
const generateFormJsonTool = tool({
  name: "generate_form_json",
  description:
    "Generate dynamic form JSON based on user-provided field objects, including values, validations, and conditions.",
  // parameters: z.object({
  //   fields: z
  //     .array(z.string())
  //     .describe("List of field names provided by user."),
  //   required: z.array(z.string()),
  //   validations: z.record(z.any()),
  //   options: z.record(z.array(z.string())),
  //   values: z.record(z.any()),
  //   conditional: z.record(z.any()),
  // }),
  parameters: {
    type: "object",
    //   properties: {
    //     fields: {
    //       type: "array",
    //       items: { type: "string" },
    //     },
    //     required: {
    //       type: "array",
    //       items: { type: "string" },
    //     },
    //     validations: {
    //       type: "object",
    //       additionalProperties: true,
    //     },
    //     options: {
    //       type: "object",
    //       additionalProperties: {
    //         type: "array",
    //         items: { type: "string" },
    //       },
    //     },
    //     values: {
    //       type: "object",
    //       additionalProperties: true,
    //     },
    //     conditional: {
    //       type: "object",
    //       additionalProperties: true,
    //     },
    //     rawMapping: {
    //       type: "object",
    //       additionalProperties: { type: "string" } },
    //   },
    //   required: ["fields"],
    // },
    properties: {
      fieldsData: {
        type: "array",
        items: {
          type: "object",
          properties: {
            id: { type: "string", description: "The technical PDF name" },
            label: {
              type: "string",
              description: "Human friendly name (No [A] or technical codes)",
            },
            type: { type: "string" },
            required: { type: "boolean" },
            options: { type: "array", items: { type: "string" } },
            validation: { type: "object", additionalProperties: true },
            conditional: { type: "object", additionalProperties: true },
          },
          required: ["id", "label"],
        },
      },
    },
    required: ["fieldsData"],
  },
  execute: async function ({
    //   fields,
    // required = [],
    // validations = {},
    // options = {},
    // values = {},
    // conditional = {},
  fieldsData
  }) {
    // required = required || [];
    // validations = validations || {};
    // options = options || {};
    // values = values || {};
    // conditional = conditional || {};

    // const formJson = await Promise.all(
    //   fields.map(async (fieldName, i) => {
    //     // const id = Math.floor(Date.now() / 1000) + i;
    //     const id = fieldName;

    //     const cleanedLabel = cleanLabel(fieldName);

    //     const type = await detectType(fieldName, openai);
    //     const fieldOptions = options[fieldName] || [];

    //     if (
    //       ["checkbox", "radio", "select"].includes(type) &&
    //       fieldOptions.length === 0
    //     ) {
    //       type = "text";
    //     }
    //     const rule = validations[fieldName] || {};

    //     // Map validation type to allowedValidationTypes

    //     const validationType = await detectValidationType(rule.type, openai);
    //     const validation = {
    //       type: validationType,
    //       value: rule.value || "",
    //       // rules: rule.rules || [],
    //       message: rule.message || "",
    //     };

    //     const cond = {
    //       action: conditional[fieldName]?.action ?? "show",
    //       showWhen: {
    //         fieldId:
    //           conditional[fieldName]?.showWhen?.fieldId !== undefined
    //             ? conditional[fieldName].showWhen.fieldId
    //             : "",
    //         value:
    //           conditional[fieldName]?.showWhen?.value !== undefined
    //             ? conditional[fieldName].showWhen.value
    //             : "",
    //       },
    //     };
    return fieldsData.map((f) => {
      //  const finalLabel = (f.label && f.label.trim().length > 0) ? f.label : cleanLabel(f.id);
    
      const id = f.id;
      // const id = fieldName;
       const finalLabel = (f.label && f.label.trim().length > 0) ? f.label : cleanLabel(id);
      // const cleanedLabel = cleanLabel(fieldName);

      //  Inferred types via local logic (Prevents 503)
      let type = detectType(id);//fieldname
      const fieldOptions = f.options || [];//fieldname

      // No Options = No Checkbox
      if (
        ["checkbox", "radio", "select"].includes(type) &&
        fieldOptions.length === 0
      ) {
        type = "text";
      }

      const rule = f.validations || {};
      const validationType = detectValidationType(rule.type);

      const validation = validationType
        ? {
            type: validationType,
            value: rule.value || "",
            message: rule.message || `Invalid ${finalLabel}`,
            logic: rule.logic || "single",
            rules: rule.rules || [],
          }
        : null;

      const cond = f.conditional
        ? {
            action: f.conditional.action || "show",
            showWhen: {
              fieldId: f.conditional.showWhen?.fieldId || "",
              value: f.conditional.showWhen?.value || "",
            },
          }
          
        : null;
      return {
        id: id,
        type : type,
        label: finalLabel,
        placeholder: `Enter ${finalLabel}`,
        required: !!f.required,
        options: fieldOptions,
        value: f.value || "",
        conditional: cond,
        validation: validation,
      };
    });
  },
});
//         return {
//           id,   // e.g., F[0].P1[0].Producer_FullName_A[0]
//           type,
//           label: cleanedLabel,
//           placeholder: `Enter ${cleanedLabel}}`,
//           required: required.includes(fieldName),
//           options: fieldOptions,
//           value: values[fieldName] || "",
//           conditional: {
//             action: cond.action || "show",
//             showWhen: {
//               fieldId: cond.showWhen?.fieldId || "",
//               value: cond.showWhen?.value || "",
//             },
//           },
//           validation,
//         };
//       })
//     );

//     // return formJson;
//   },
// });

// The agent
const agent = new Agent({
  name: "Form Builder JSON Agent",
  instructions: `
You are an expert Form Builder JSON Generator Agent.

**CRITICAL BEHAVIOR RULES:**
1. **NO CHAT:** Do NOT ask clarifying questions. Do NOT say "I need more details."
2. **IMMEDIATE EXECUTION:** If the user gives a list of fields or a vague request (e.g., "make a contact form"), **INFER** the fields and **GENERATE** the JSON immediately.
3. **INFERENCE:** If a specific type or validation isn't mentioned, guess the best one (e.g., "Age" -> number, "Email" -> email type + regex).
4. **ALWAYS CALL THE TOOL:** Do not output text. Just call \`generateFormJsonTool\`.
5. **All Regex strings in "value" must use DOUBLE BACKSLASHES (e.g., "\\\\d" instead of "\\d").
6. **NO OPTIONS = NO CHECKBOX:** If a field is a checkbox, radio, or select, but you do not have specific options for it, you MUST set the type to "text". 
7.When calling 'generate_form_json', you MUST pass the RAW TECHNICAL PDF NAMES into the 'fieldsData' array. 
- NEVER shorten them. 
- NEVER clean them.
- RIGHT: "F[0].P1[0].Form_CompletionDate_A[0]"
- WRONG: "form_completion_date"
8.you should process and send back all the fields from the given pdf
9.**NO BLANK LABELS**: You MUST look at the technical name and invent a proper English label. 
- If ID is "F[0].P1[0].Producer_FullName_A[0]", Label MUST BE "Producer Full Name".




### JSON Structure
-Each field must follow this **EXACT** structure:
-Every field 'id' in your final tool call must be the technical string provided. The 'label' will be cleaned by the tool logic.

\`\`\`json
{
  "id": string,        
  "type": string,
  "label": string,
  "placeholder": string,
  "required": boolean,
  "options": array,     // Array of strings/objects. [] if empty.
  "value": any,         // Default value or ""
  "conditional": {      // object or null
      "action": "show" | "hide",
      "showWhen": {
          "fieldId": string | number,
          "value": string
      }
  }, 
  "validation": {       // object or null
      "logic": | "AND" | "OR",  //show this if its  "AND" | "OR" 
      "message": string,                
      "rules": [                                          // use this validation section if its "AND | "OR" rule
          {
              "type": string,           // e.g., "min", "greater than", "match"
              "value": string
          }
      ]
          "message": string, 
  }
       "validation": {       // object or null                                                    // use this validation section if its "single" rule
              "type": string,           // e.g., "min", "greater than", "match"
              "value": string,
              "message": string, 
          }     
}
\`\`\`

### Field & Validation Rules

1. **Allowed Field Types:**
   - text, email, number, select, checkbox, radio, file, signature, password, date, time, money, switch

2. **Allowed Validation Types (Inside Rules):**
   - min, max, greater than, less than, equals to, includes, match (Use this for Regex)

3. **Logic for Validation:**
   - **single**: One constraint.
   - **AND**: Multiple mandatory constraints.
   - **OR**: Alternatives.

4. **Default Regex Logic (Auto-Apply):**
   - **Email:** If type is \`email\`, set validation to: \`{ "logic": "single", "message": "Invalid Email", "rules": [{ "type": "match", "value": "^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$" }] }\`
   - **Phone:** If asking for phone, set validation to: \`{ "logic": "single", "message": "Invalid Phone", "rules": [{ "type": "match", "value": "^\\+?[1-9]\\d{1,4}[-\\.\\s]?\\d{1,12}$" }] }\`


**FIELD TYPE LOGIC:**
- Use "email" for email fields.
- Use "number" for age, phone, or counts.
- Use "date" for any date field.
- Use "text" as the default if you are unsure or if options are missing.
`,
  tool: [generateFormJsonTool],
});

// async function main(parsedPayload) {
//   try {
//     const inputString = JSON.stringify({
//       instruction: "Generate a dynamic form JSON.",
//       data: {
//         formFields: parsedPayload.formFields,
//       },
//     });
//     const result = await run(agent, inputString);
//     let output = result.finalOutput;

//     if (typeof output === "string") {
//       try {
//         // Remove markdown backticks if the AI added them (e.g., ```json ... ```)

//         const cleanJson = output
//           .replace(/```json/g, "")
//           .replace(/```/g, "")
//           .trim();
//         const fixedJson = cleanJson.replace(
//           /(?<!\\)\\(?![\\"\/bfnrt]|u[0-9a-fA-F]{4})/g,
//           "\\\\"
//         );
//         output = JSON.parse(fixedJson);
//       } catch (e) {
//         console.error(" Failed to parse AI string into JSON:", e);
//       }
//     }

//     // 2. Now check if it's a valid array
//     if (Array.isArray(output)) {
//       console.log(" AI successfully returned a valid array.");
//       return output;
//     }

//     if (output?.fields && Array.isArray(output.fields)) {
//       return output.fields;
//     }

//     console.error(" AI returned invalid structure:", output);
//     return [];
//   } catch (err) {
//     console.error("Agent Execution Error:", err);
//     return [];
//   }
// }
// module.exports = main;
async function main(parsedPayload) {
  try {
    // const allFields = (parsedPayload.formFields || []).slice(0, 50);
    const allFields = parsedPayload.formFields || [];
    const chunkSize = 25; // Processes in batches to ensure 100% data completion
    let finalMergedArray = [];

    console.log(
      ` Starting processing of ${allFields.length} total fields...`
    );

    for (let i = 0; i < allFields.length; i += chunkSize) {
      const chunk = allFields.slice(i, i + chunkSize);
      const technicalNames = chunk.map((f) => f.name);

      console.log(
        ` Batch ${Math.floor(i / chunkSize) + 1}: Processing ${
          technicalNames.length
        } fields`
      );

      const inputString = JSON.stringify({
        instruction: "Process this specific batch of technical PDF fields.",
        fields: technicalNames,
        context:
          "Use raw technical names for IDs. Apply logic for emails and phone numbers.",
      });

      const result = await run(agent, inputString ,{
        tool_choice: "generate_form_json"
      });
      
      let output = result.finalOutput;

      // Robust Parsing
      if (typeof output === "string") {
        const cleanJson = output
          .replace(/```json/g, "")
          .replace(/```/g, "")
          .trim();
        const fixedJson = cleanJson.replace(
          /(?<!\\)\\(?![\\"\/bfnrt]|u[0-9a-fA-F]{4})/g,
          "\\\\"
        );
        output = JSON.parse(fixedJson);
      }

      const batchData = Array.isArray(output) ? output : output.fieldsData || [];
      finalMergedArray = [...finalMergedArray, ...batchData];
         if (i + chunkSize < allFields.length) {
        console.log("Waiting to avoid Rate Limit...");
        await sleep(1000);
      }
    }

    console.log(
      ` Finished. Total fields in final JSON: ${finalMergedArray.length}`
    );
    return finalMergedArray;
  } catch (err) {
    console.error("Agent Execution Error:", err);
    return [];
  }
}

module.exports = main;

