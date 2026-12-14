import{a as e,i as t,l as n,t as r}from"./app-BqiQTdBs.js";var i=JSON.parse(`{"path":"/docs/shared/jmespathFilter.html","title":"","lang":"en-US","frontmatter":{},"git":{"contributors":[{"name":"f-w","username":"f-w","email":"fred.wen@gov.bc.ca","commits":1,"url":"https://github.com/f-w"},{"name":"Copilot","username":"Copilot","email":"223556219+Copilot@users.noreply.github.com","commits":1,"url":"https://github.com/Copilot"}],"changelog":[{"hash":"bf911876ad9744fb619510c9bdd1b93b4ce7f231","time":1797290336000,"email":"fred.wen@gov.bc.ca","author":"f-w","message":"Fix notification message schema validation","coAuthors":[{"name":"Copilot","email":"223556219+Copilot@users.noreply.github.com"}]}]},"filePathRelative":"docs/shared/jmespathFilter.md"}`),a={name:`jmespathFilter.md`};function o(r,i,a,o,s,c){return n(),e(`div`,null,[...i[0]||=[t(`pre`,null,[t(`code`,null,`  <div class="description">a string conforming to jmespath <a href="http://jmespath.org/specification.html#filter-expressions">filter expressions syntax</a> after the question mark (?). The filter is matched against the <i><a href="../api-subscription#data">data</a></i> field of the subscription. Examples of filter
    <ul>
      <li>simple <br/>
        <i>province == 'BC'</i>
      </li>
      <li>calling jmespath's <a href="http://jmespath.org/specification.html#built-in-functions">built-in functions</a> <br/>
        <i>contains(province,'B')</i>
      </li>
      <li>calling <a href="../config-notification/#broadcast-push-notification-custom-filter-functions">custom filter functions</a><br/>
        <i>contains_ci(province,'b')</i>
      </li>
      <li>compound <br/>
        <i>(contains(province,'BC') || contains_ci(province,'b')) && city == 'Victoria' </i>
      </li>
    </ul>
    All of above filters will match data object <i>{"province": "BC", "city": "Victoria"}</i>
  </div>
`)],-1)]])}var s=r(a,[[`render`,o]]);export{i as _pageData,s as default};