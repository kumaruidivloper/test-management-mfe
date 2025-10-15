import { NgModule, Injector, provideBrowserGlobalErrorListeners, DoBootstrap } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { AppRoutingModule } from './app-routing-module';
import { CommonModule } from '@angular/common';
import { AppComponent } from './app';
import { ReactiveFormsModule } from '@angular/forms';
import { HttpClientModule } from '@angular/common/http';

@NgModule({
  declarations: [
    AppComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    CommonModule,
    ReactiveFormsModule,
    HttpClientModule
  ],
  providers: [
    provideBrowserGlobalErrorListeners()
  ],
  bootstrap: [] // 👈 empty bootstrap
})
export class AppModule implements DoBootstrap {
  constructor(private injector: Injector) {}

  ngDoBootstrap(): void {
    const elementName = 'test-management-mfe';
    
    // Check if already defined to avoid the error you mentioned
    if (!customElements.get(elementName)) {
      const element = createCustomElement(AppComponent, {
        injector: this.injector
      });
      customElements.define(elementName, element);
      console.log(`${elementName} custom element defined successfully`);
    } else {
      console.log(`${elementName} already defined`);
    }
  }
}
