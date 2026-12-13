---
name: git-commit
description: 'Commit or amend all current changes locally, recording the chat prompts and agent responses in the commit message. Use for /git-commit, saving chat history to a git commit, or amending a commit with chat history.'
argument-hint: 'Optional: amend [<commit>], insert after <commit>, set LLM to <model>'
disable-model-invocation: true
---

Add and commit all current changes. Save chat prompts and agent responses to the commit message using following format where `<>` denotes placeholder:

```
<summary of changes within 50 characters>
Chats with <LLM name used to handle this prompt unless explicitly stated otherwise>:
<numbered list of prompts and, unless explicitly stated otherwise, corresponding agent responses in this GH copilot chat session starting from either the beginning or previous `/git-commit*` to this last `/git-commit*`, excluding all `/git-commit*` prompts and corresponding agent responses.>
```

If asked to amend, append the prompts and responses to the previous commit message in the same format as above.

When either amending a commit or inserting after a commit other than HEAD, replay its descendants.

Do not run git push. Only commit the changes locally.
