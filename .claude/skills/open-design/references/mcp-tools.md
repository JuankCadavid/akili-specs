# OpenDesign MCP tools

The server exposes 22 tools (checked against OpenDesign 0.27.4). The live tool schemas win.

## Tools

| Group | Tools |
|---|---|
| Brief | `collect_brief`, `confirm_brief` |
| Projects | `list_projects`, `get_active_context`, `get_project`, `create_project`, `delete_project` |
| Files | `list_files`, `get_file`, `get_artifact`, `search_files`, `create_artifact`, `write_file`, `delete_file` |
| Discovery | `list_skills`, `list_plugins`, `list_agents` |
| Generation | `start_run`, `get_run`, `cancel_run` |
| Cloud | `start_vela_login`, `get_vela_login_status` |

Notes:

- Pass `project` explicitly. When it is omitted, the tools use the project open in the app.
- `get_artifact` returns the entry file and the files it references. `get_file` reads one text file.
- `get_project` returns `resolvedDir`, the project folder on disk.
- Call `list_agents` before passing `start_run.agent`. Do not guess an id.
- `delete_project` and `delete_file` run only when the user asks.
- Tool ids are protocol, not user copy.

## Resources

| Resource | Holds |
|---|---|
| `od://design-systems/<id>/DESIGN.md` | A design system: palette, typography, voice |
| `od://skills/<id>/SKILL.md` | A skill's instructions |
| `od://focus/active` | The project and file open in the app |

## Skills and plugins

`start_run` takes `skill` and `plugin` separately. These ids are examples. The live lists from `list_skills` and `list_plugins` are the authority. Both lists are large: search them, do not print them.

| Pass as | Examples |
|---|---|
| `skill` | `design-md`, `plan-design-review`, `impeccable-design-polish`, `slides`, `video-hyperframes` |
| `plugin` | `example-web-prototype`, `example-mobile-app`, `example-saas-landing`, `example-dashboard`, `example-critique`, `od-react-export`, `od-nextjs-export`, `od-vue-export` |
