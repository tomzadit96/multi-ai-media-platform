flowchart TD
A[Start] --> B[Login Page]
B --> C{Authenticated?}
C -- No --> D[Signup Page]
D --> B
C -- Yes --> E[User Dashboard]
E --> F{Select Tool}
F -- Text to Image --> G[Text to Image Tool]
F -- Text to Video --> H[Text to Video Tool]
F -- Image to Video --> I[Image to Video Tool]
G --> J[Call Generate API]
H --> J
I --> J
J --> K[Check Credits]
K --> L{Enough Credits?}
L -- Yes --> M[Call Replicate API]
L -- No --> N[Show Insufficient Credits]
M --> O[Store Generation History]
O --> P[Return Result]
P --> Q[Show Result]
Q --> E
N --> E
E --> R[Topup Credits Page]
R --> S[Call Payment API]
S --> T[Payment Webhook]
T --> U[Update Credits]
U --> E
V[Admin Login] --> W{Admin Auth?}
W -- Yes --> X[Admin Dashboard]
W -- No --> V
X --> Y[Manage Users]
X --> Z[Manage History]
X --> AA[Manage Models]
X --> AB[Manage Topups]