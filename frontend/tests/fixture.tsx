import { createRoot } from "react-dom/client";
import { useState } from "react";
import { Workspace, workspaces, type Role } from "../components/workspace";
import { ImageUpload } from "../components/ui/image-upload";
import { Field } from "../components/ui/fields";

function Form() {
  const [files, change] = useState<File[]>([]);
  const [error, set] = useState("");
  return (
    <main className="wrap py-panel">
      <h1>Component tests</h1>
      <Field
        label="Quantity"
        hint="Whole units"
        error={error}
        onChange={(event) =>
          set(
            /^[1-9]\d*$/.test(event.target.value)
              ? ""
              : "Enter a positive whole number",
          )
        }
      />
      <ImageUpload files={files} onChange={change} maxFiles={2} />
    </main>
  );
}
const role = location.hash.slice(1) as Role;
const config = workspaces[role];
createRoot(document.getElementById("root")!).render(
  config ? (
    <Workspace
      role={role}
      active={config.order[0]}
      links={Object.fromEntries(config.order.map((key) => [key, "#" + key]))}
    >
      <h1>Layout test</h1>
    </Workspace>
  ) : (
    <Form />
  ),
);
