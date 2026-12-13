const db = supabase.createClient(
    "https://tglbmfhvtkukijwlftez.supabase.co",
    "sb_publishable_G9Br86zHsKa-ywxqVAfjUA_DKNgaFbr"
);

const get = id => document.getElementById(id);

let channel = null;

function showStatus(message) {
    get("status").textContent = message;
}

// Login
get("loginBtn").onclick = async function () {
    const { error } = await db.auth.signInWithPassword({
        email: get("email").value,
        password: get("password").value
    });

    if (error) {
        showStatus(error.message);
        return;
    }

    get("login").hidden = true;
    get("workspace").hidden = false;

    await loadProjects();
    startRealtime();

    showStatus("Login successful");
};

// Read projects
async function loadProjects() {
    const { data, error } = await db
        .from("projects")
        .select("*")
        .order("id");

    if (error) {
        showStatus(error.message);
        return;
    }

    const selected = get("projects").value;
    get("projects").innerHTML = "";

    data.forEach(project => {
        const option = document.createElement("option");
        option.value = project.id;
        option.textContent = project.name;
        get("projects").appendChild(option);
    });

    if (data.some(project => String(project.id) === selected)) {
        get("projects").value = selected;
    }

    await loadCode();
}

// Create project
get("createBtn").onclick = async function () {
    const name = get("projectName").value.trim();

    if (!name) {
        showStatus("Enter project name");
        return;
    }

    const { error } = await db
        .from("projects")
        .insert({ name: name, code: "" });

    if (error) {
        showStatus(error.message);
        return;
    }

    get("projectName").value = "";
    await loadProjects();
    showStatus("Project created");
};

// Read code
async function loadCode() {
    const id = get("projects").value;

    if (!id) {
        get("editor").value = "";
        return;
    }

    const { data, error } = await db
        .from("projects")
        .select("code")
        .eq("id", id)
        .single();

    if (error) {
        showStatus(error.message);
        return;
    }

    get("editor").value = data.code || "";
}

get("projects").onchange = loadCode;

// Update code
get("saveBtn").onclick = async function () {
    const id = get("projects").value;

    if (!id) {
        showStatus("Select a project");
        return;
    }

    const { error } = await db
        .from("projects")
        .update({ code: get("editor").value })
        .eq("id", id);

    showStatus(error ? error.message : "Code saved");
};

// Delete project
get("deleteBtn").onclick = async function () {
    const id = get("projects").value;

    if (!id || !confirm("Delete this project?")) {
        return;
    }

    const { error } = await db
        .from("projects")
        .delete()
        .eq("id", id);

    if (error) {
        showStatus(error.message);
        return;
    }

    await loadProjects();
    showStatus("Project deleted");
};

// Real-time updates
function startRealtime() {
    if (channel) return;

    channel = db
        .channel("project-changes")
        .on(
            "postgres_changes",
            {
                event: "*",
                schema: "public",
                table: "projects"
            },
            async payload => {
                if (payload.eventType === "UPDATE") {
                    if (
                        String(payload.new.id) ===
                        get("projects").value
                    ) {
                        get("editor").value =
                            payload.new.code || "";

                        showStatus("Code updated in real time");
                    }
                } else {
                    await loadProjects();
                }
            }
        )
        .subscribe();
}

// Logout
get("logoutBtn").onclick = async function () {
    const { error } = await db.auth.signOut();

    if (error) {
        showStatus(error.message);
        return;
    }

    if (channel) {
        await db.removeChannel(channel);
        channel = null;
    }

    get("workspace").hidden = true;
    get("login").hidden = false;
    get("password").value = "";
    get("editor").value = "";

    showStatus("Logged out");
};