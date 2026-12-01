
import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';

@Component({
  selector: 'app-contact',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './contact.component.html',
  styleUrl: './contact.component.css'
})
export class ContactComponent {

  contact = {
    name: '',
    email: '',
    subject: '',
    message: ''
  };

  formChecked = false;

  checkForm(form: NgForm): void {
    this.formChecked = false;

    if (form.invalid) {
      form.control.markAllAsTouched();
      return;
    }

    this.formChecked = true;
  }
}
