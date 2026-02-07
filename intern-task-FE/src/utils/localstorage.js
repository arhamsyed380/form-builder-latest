import React, { useState, useEffect, useRef } from "react";
useEffect(() => {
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
