import{a as e,i as t,l as n,s as r,t as i}from"./app-slbn1rgU.js";var a=JSON.parse(`{"path":"/docs/shared/filterQueryParam.html","title":"","lang":"en-US","frontmatter":{},"git":{"contributors":[{"name":"f-w","username":"f-w","email":"fred.wen@gov.bc.ca","commits":1,"url":"https://github.com/f-w"},{"name":"Copilot","username":"Copilot","email":"223556219+Copilot@users.noreply.github.com","commits":1,"url":"https://github.com/Copilot"}],"changelog":[{"hash":"ebb0d4bc2c71e2cdfdf7b8b9a5145fde82f3d8b4","time":1797273348000,"email":"fred.wen@gov.bc.ca","author":"f-w","message":"Prepare NotifyBC 7.0 release and documentation","coAuthors":[{"name":"Copilot","email":"223556219+Copilot@users.noreply.github.com"}]}]},"filePathRelative":"docs/shared/filterQueryParam.md"}`),o={name:`filterQueryParam.md`};function s(i,a,o,s,c,l){return n(),e(`div`,null,[...a[0]||=[t(`p`,null,[r(`a filter containing properties `),t(`em`,null,`where`),r(`, `),t(`em`,null,`fields`),r(`, `),t(`em`,null,`order`),r(`, `),t(`em`,null,`skip`),r(`, and `),t(`em`,null,`limit`)],-1),t(`pre`,null,[t(`code`,null,`- parameter name: filter
- required: false
- parameter type: query
- data type: object

The filter can be expressed as either

  1. URL-encoded stringified JSON object (see example below); or
  2. in the format supported by [qs](https://github.com/ljharb/qs), for example \`?filter[where][created][$gte]="2023-01-01"&filter[where][created][$lt]="2024-01-01"\`

Regardless, the filter will have to be parsed into a JSON object conforming to

\`\`\`json
{
    "where": {...},
    "fields": ...,
    "order": ...,
    "skip": ...,
    "limit": ...,
}
\`\`\`

All properties are optional. The syntax for each property is documented, respectively
- for *where* , see MongoDB [Query Documents](https://www.mongodb.com/docs/manual/tutorial/query-documents/)
- for *fields* , see Mongoose [select](https://mongoosejs.com/docs/api/query.html#Query.prototype.select())
- for *order*, see Mongoose [sort](https://mongoosejs.com/docs/api/query.html#Query.prototype.sort())
- for *skip*, see MongoDB [cursor.skip](https://www.mongodb.com/docs/manual/reference/method/cursor.skip/)
- for *limit*, see MongoDB [cursor.limit](https://www.mongodb.com/docs/manual/reference/method/cursor.limit/)
`)],-1)]])}var c=i(o,[[`render`,s]]);export{a as _pageData,c as default};