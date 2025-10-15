import { Component, OnInit, OnDestroy, ChangeDetectorRef, NgZone } from '@angular/core';
import { Subject, Subscription, takeUntil } from 'rxjs';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MockApiService } from './services/mock-api.service';

declare const window: any;
@Component({
  selector: 'app-root',
  standalone: false,
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class AppComponent {
  title = 'test-management-mfe';
  testUser: any;
  users: any[] = [];
  currentTheme = 'light';
  MessageFromHost: any = null;
  userInfo: any = {};
  loading = false;
  private subscriptions: Subscription[] = [];
  private messageBus: any;
  private destroy$ = new Subject<void>();
  myForm: FormGroup;


  constructor(
    private cdr: ChangeDetectorRef,
    private ngZone: NgZone,
    private fb: FormBuilder,
    private mockApiService: MockApiService
  ) {
    this.myForm = this.fb.group({
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      gender: ['', Validators.required],
      dob: ['', Validators.required]
    });
  }

  ngOnInit() {
    this.messageBus = (window as any).messageBus;
    
    if (this.messageBus) {
      this.setupMessageBusListeners();
      this.loadInitialData();
      this.cdr.detectChanges();
      // Notify host that MFE is loaded
      this.messageBus.emit('MFE_LOADED', {
        component: 'TestManagement',
        version: '2.0.0'
      }, 'mfe');
      setTimeout(() => {
  console.log('📅 Raw DOB:', this.testUser.dob);

  let formattedDOB = '';

  if (this.testUser?.dob) {
    if (this.testUser.dob.includes('/')) {
      // Format: DD/MM/YYYY → convert to YYYY-MM-DD
      const [day, month, year] = this.testUser.dob.split('/');
      formattedDOB = `${year}-${month}-${day}`;
    } else if (this.testUser.dob.includes('-')) {
      // Format: already YYYY-MM-DD → use as is
      formattedDOB = this.testUser.dob;
    }
  }

  this.myForm.patchValue({
    firstName: this.testUser.firstName || '',
    lastName: this.testUser.lastName || '',
    gender: this.testUser.gender || '',
    dob: formattedDOB || ''
  });

  console.log('✅ Patched DOB:', formattedDOB);
}, 500);
    } else {
      console.error('MessageBus not available');
    }
  }

  private setupMessageBusListeners() {
    // Listen for host messages
    const hostMessagesSubscription = this.messageBus.on('HOST_MESSAGE').subscribe((event: any) => {
      console.log('Received message from host:', event.payload);
      this.MessageFromHost = event.payload;
      this.cdr.detectChanges();
    });

    // Listen for state changes
    const stateSubscription = this.messageBus.getState().subscribe((state: any) => {
      this.userInfo = state.userInfo || {};
      this.currentTheme = state.theme || 'light';
      this.cdr.detectChanges();
    });

    // Listen for data responses
    const dataResponseSubscription = this.messageBus.on('DATA_RESPONSE').subscribe((event: any) => {
      console.log('newItem:' + event.payload.requestId)
      if (event.payload.requestId === 'user-list') {
        this.users = event.payload.data.users;
        this.loading = false;
        this.cdr.detectChanges();
      } else {
        console.log('message event to load the data in the form::::' + event.payload.data.dob)
        this.testUser = event.payload.data;
        this.loading = false;
        this.cdr.detectChanges();
      }
      this.cdr.detectChanges();
    });

    this.subscriptions.push(hostMessagesSubscription, stateSubscription, dataResponseSubscription);
  }

  private loadInitialData() {
    // Get current state
    const currentState = this.messageBus.getCurrentState();
    this.userInfo = currentState.userInfo || {};
    this.currentTheme = currentState.theme || 'light';

    // Request user data from host
    this.requestUserData();
    this.cdr.detectChanges();
  }

  requestUserData() {
    this.loading = false;
    this.messageBus.emit('REQUEST_DATA', {
      requestId: 'test-user-list',
      type: 'test-users'
    }, 'mfe');
    this.cdr.detectChanges();
  }

onSubmit() {
  if (this.myForm.valid) {
    // Extract form values
    const formValue = this.myForm.value;

    // Convert DOB from YYYY-MM-DD → DD/MM/YYYY
    let formattedDOB = formValue.dob;
    if (formattedDOB) {
      const [year, month, day] = formattedDOB.split('-');
      formattedDOB = `${day}/${month}/${year}`;
    }

    // Build updated user object
    const updatedUser = {
      ...formValue,
      dob: formattedDOB
    };

    console.log('✅ Form Submitted:', updatedUser);
    //localStorage.setItem('formSubmit', JSON.stringify(updatedUser));
    this.submitForm();
    // Notify host about user addition/update
    // this.messageBus.emit(
    //   'TEST_USER_UPDATED',
    //   { user: updatedUser },
    //   'mfe'
    // );

  } else {
    console.warn('⚠️ Please fill all required fields');
  }
}

saveFormData() {
   let tempForm = this.myForm.value;
    this.mockApiService
      .saveUserData(tempForm)
      .pipe(
        takeUntil(this.destroy$),
      )
      .subscribe({
        next: (savedData) => {
          console.log('form submitted successfully!',savedData);
           this.messageBus.emit(
            'TEST_USER_UPDATED',
            { user: savedData },
            'mfe'
          );
        },
        error: (error) => {
          console.error("Error submitting form:", error);
        },
      });
}

updateFormData() {
   let tempForm = this.myForm.value;
    this.mockApiService
      .updateUserData(tempForm, 1)
      .pipe(
        takeUntil(this.destroy$),
      )
      .subscribe({
        next: (savedData) => {
          console.log('form submitted successfully!',savedData);
           this.messageBus.emit(
            'TEST_USER_UPDATED',
            { user: savedData },
            'mfe'
          );
        },
        error: (error) => {
          console.error("Error submitting form:", error);
        },
      });
}


 private submitForm(): void {
    this.mockApiService
      .checkIfFormExists()
      .pipe(takeUntil(this.destroy$))
      .subscribe({
        next: (response: any) => {
          console.log(response);
          if (response.length > 0) {
            this.updateFormData();
          } else {
            this.saveFormData();
          }
        },
        error: (error) => {
          console.error("Error loading saved form state:", error);
        },
      });
  }

  
}