import { z } from "zod";

export const buildZodSchema = (fields) => {
  const shape = {};

  fields.forEach((field) => {
    let rule;

    switch (field.type) {
      case "number":
        // treating the input as string first
        rule = z
          .preprocess((val) => val ?? "", z.string())
          .refine((val) => val.trim() !== "", {
            message: field.required ? "This field is required" : undefined,
          })
          .refine((val) => !isNaN(Number(val)), {
            message: "Must be a number",
          })
          .transform((val) => Number(val)); // convert to actual number after validation

        if (field.validation) {
          const { type, value, logic, rules } = field.validation;
          const numericValue = Number(value);

          if (!logic && type) {
            switch (type) {
              case "min":
                rule = rule.refine(
                  (val) => val.toString().length >= numericValue,
                  {
                    message:
                      field.validation.message ||
                      `Must have at least ${numericValue} digits`,
                  }
                );
                break;

              case "max":
                rule = rule.refine(
                  (val) => val.toString().length <= numericValue,
                  {
                    message:
                      field.validation.message ||
                      `Must have at most ${numericValue} digits`,
                  }
                );
                break;

              case "greater than":
                rule = rule.refine((val) => val > numericValue, {
                  message:
                    field.validation.message ||
                    `Must be greater than ${numericValue}`,
                });
                break;

              case "less than":
                rule = rule.refine((val) => val < numericValue, {
                  message:
                    field.validation.message ||
                    `Must be less than ${numericValue}`,
                });
                break;

              case "equals to":
                rule = rule.refine((val) => val === numericValue, {
                  message:
                    field.validation.message || `Must equal ${numericValue}`,
                });
                break;
            }
          }
     
          if (logic && Array.isArray(rules) && rules.length > 0) {
            if (logic === "AND") {
              rule = rule.superRefine((val, ctx) => {
                const failed = rules
                  .map((r) => {
                    const v = Number(r.value);
                    let passed = true;
                    switch (r.type) {
                      case "min":
                        passed = val.toString().length >= v;
                        break;
                      case "max":
                        passed = val.toString().length <= v;
                        break;
                      case "greater than":
                        passed = val > v;
                        break;
                      case "less than":
                        passed = val < v;
                        break;
                      case "equals to":
                        passed = val === v;
                        break;
                    }
                    return passed
                      ? null
                      : `${r.type} condition failed (${r.type} ${r.value})`;
                  })
                  .filter(Boolean);

                if (failed.length > 0) {
                  ctx.addIssue({
                    code: "custom",
                    message: field.validation.message ||failed.join(" and "),
                  });
                }
              });
            } else if (logic === "OR") {
              rule = rule.superRefine((val, ctx) => {
                const passed = rules.some((r) => {
                  const v = Number(r.value);
                  switch (r.type) {
                    case "min":
                      return val.toString().length >= v;
                    case "max":
                      return val.toString().length <= v;
                    case "greater than":
                      return val > v;
                    case "less than":
                      return val < v;
                    case "equals to":
                      return val === v;
                    default:
                      return true;
                  }
                });

                if (!passed) {
                  const messages = rules.map(
                    (r) =>
                      `${r.type} condition not satisfied (${r.type} ${r.value})`
                  );
                  ctx.addIssue({
                    code:"custom", 
                    message: field.validation.message ||messages.join(" or "),
                  });
                }
              });
            }
          }
        }
        break;
      case "text":
      case "email":
      case "password":
        rule = z.string();

        const textV = field.validation;

        if (textV) {
          const { type, value, logic, rules } = textV;
          if (!logic && type) {
            if (type === "min")
              rule = rule.min(
                Number(value),
                field.validation.message ||
                  `${field.label} must be at least ${value} characters`
              );
            if (type === "max")
              rule = rule.max(
                Number(value),
                field.validation.message ||
                  `${field.label} must be at most ${value} characters`
              );
            if (type === "includes")
              rule = rule.refine(
                (val) => val.includes(value),
                field.validation.message ||
                  `${field.label} must include "${value}"`
              );
            if (type === "match")
              rule = rule.regex(
                new RegExp(value),
                field.validation.message ||
                  `${field.label} must match the required pattern`
              );
            if (type === "equals to")
              rule = rule.refine(
                (val) => val === value,
                field.validation.message ||
                  `${field.label} must equal "${value}"`
              );
          }

          if (logic && Array.isArray(rules) && rules.length > 0) {
      if (logic === "AND") {
        rule = rule.superRefine((val, ctx) => {
          const failed = rules
            .map((r) => {
              const v = r.value;
              let passed = true;
              switch (r.type) {
                case "min":
                  passed = val.length >= Number(v);
                  break;
                case "max":
                  passed = val.length <= Number(v);
                  break;
                case "includes":
                  passed = val.includes(v);
                  break;
                case "match":
                  passed = new RegExp(v).test(val);
                  break;
                case "equals to":
                  passed = val === v;
                  break;
              }
              return passed
                ? null
                : `${r.type} condition failed (${r.type} ${v})`;
            })
            .filter(Boolean);

          if (failed.length > 0) {
            ctx.addIssue({
              code:"custom",
              message: failed.join(" and "),
            });
          }
        });
      } else if (logic === "OR") {
        rule = rule.superRefine((val, ctx) => {
          const passed = rules.some((r) => {
            const v = r.value;
            switch (r.type) {
              case "min":
                return val.length >= Number(v);
              case "max":
                return val.length <= Number(v);
              case "includes":
                return val.includes(v);
              case "match":
                return new RegExp(v).test(val);
              case "equals to":
                return val === v;
              default:
                return true;
            }
          });

          if (!passed) {
            const messages = rules.map(
              (r) =>
                `${r.type} condition not satisfied (${r.type} ${r.value})`
            );
            ctx.addIssue({
              code: "custom",
              message: field.validation.message || messages.join(" or "),
            });
          }
        });
      }
    }
  }
  break;

  ``
      case "checkbox":
        rule = z.array(z.string());

        if (field.required) {
          rule = rule.min(
            1,
            field.validation?.message || `${field.label} is required`
          );
        }

        if (field.validation) {
          const { type, message } = field.validation;

          if (type === "istrue") {
            rule = rule.refine((val) => val.length > 0, {
              message: message || "This checkbox must be checked",
            });
          } else if (type === "isfalse") {
            rule = rule.refine((val) => val.length === 0, {
              message: message || "This checkbox must be unchecked",
            });
          }
        }
        break;
      case "signature":
        rule = z.string();
        if (field.required) {
          rule = rule.refine((val) => val.trim() !== "", {
            message: `${field.label} is required`,
          });
        }
        break;

      default:
        rule = z.any();
    }

    if (field.required) {
      rule = rule.refine(
        (val) => val !== "" && val !== undefined && val !== null,
        { message: `${field.label} is required` }
      );
    }

    shape[String(field.id)] = rule;
  });

  return z.object(shape);
};
