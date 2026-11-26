import { Component, input } from '@angular/core';
@Component({ selector: 'app-page-header', template: `<div class="page-header d-flex align-items-center justify-content-between flex-wrap gap-2"><div><h2 class="h4 mb-1">{{ title() }}</h2>@if (subtitle()) { <p class="text-secondary mb-0">{{ subtitle() }}</p> }</div><div><ng-content /></div></div>` })
export class PageHeader { title = input(''); subtitle = input(''); }
