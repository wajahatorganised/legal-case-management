const mongoose = require('mongoose');
const dotenv = require('dotenv');
dotenv.config();

const User = require('./models/User');
const Client = require('./models/Client');
const Case = require('./models/Case');

const seed = async () => {
  await mongoose.connect(process.env.MONGO_URI);
  console.log('Connected to MongoDB for seeding...');

  await User.deleteMany({});
  await Client.deleteMany({});
  await Case.deleteMany({});

  const users = await User.create([
    { name: 'Sarah Mitchell', email: 'admin@lexfirm.com', password: 'password123', role: 'admin', phone: '555-0100', barNumber: 'BAR-001', specialization: 'Corporate Law' },
    { name: 'James Carter', email: 'james@lexfirm.com', password: 'password123', role: 'lawyer', phone: '555-0101', barNumber: 'BAR-002', specialization: 'Criminal Defense' },
    { name: 'Elena Rodriguez', email: 'elena@lexfirm.com', password: 'password123', role: 'lawyer', phone: '555-0102', barNumber: 'BAR-003', specialization: 'Family Law' },
    { name: 'Marcus Webb', email: 'marcus@lexfirm.com', password: 'password123', role: 'assistant', phone: '555-0103', barNumber: '', specialization: '' },
  ]);

  console.log('Users seeded:', users.length);

  const clients = await Client.create([
    { name: 'TechCorp Industries', email: 'legal@techcorp.com', phone: '555-1001', address: { street: '100 Tech Ave', city: 'San Francisco', state: 'CA', zip: '94102' }, occupation: 'Technology Company', notes: 'Major corporate client. Handle all IP disputes.', assignedLawyer: users[0]._id, createdBy: users[0]._id },
    { name: 'Robert Johnson', email: 'rjohnson@email.com', phone: '555-1002', address: { street: '456 Oak Street', city: 'Los Angeles', state: 'CA', zip: '90001' }, occupation: 'Business Owner', assignedLawyer: users[1]._id, createdBy: users[0]._id },
    { name: 'Maria Santos', email: 'msantos@email.com', phone: '555-1003', address: { street: '789 Pine Road', city: 'San Diego', state: 'CA', zip: '92101' }, occupation: 'Teacher', assignedLawyer: users[2]._id, createdBy: users[0]._id },
    { name: 'David Chen', email: 'dchen@email.com', phone: '555-1004', address: { street: '321 Elm Drive', city: 'Sacramento', state: 'CA', zip: '95814' }, occupation: 'Engineer', assignedLawyer: users[1]._id, createdBy: users[0]._id },
    { name: 'Global Ventures LLC', email: 'contact@globalventures.com', phone: '555-1005', address: { street: '555 Business Blvd', city: 'San Jose', state: 'CA', zip: '95110' }, occupation: 'Investment Firm', assignedLawyer: users[0]._id, createdBy: users[0]._id },
  ]);

  console.log('Clients seeded:', clients.length);

  const now = new Date();
  const future = (days) => new Date(now.getTime() + days * 24 * 60 * 60 * 1000);
  const past = (days) => new Date(now.getTime() - days * 24 * 60 * 60 * 1000);

  await Case.create([
    {
      caseNumber: 'LCM-2026-10001',
      title: 'TechCorp vs. NovaSoft - IP Infringement',
      description: 'Intellectual property infringement case involving software patent violations. NovaSoft allegedly used TechCorp proprietary algorithms without license.',
      status: 'active',
      priority: 'high',
      type: 'corporate',
      client: clients[0]._id,
      assignedLawyer: users[0]._id,
      assistants: [users[3]._id],
      opposingCounsel: 'Williams & Associates',
      judge: 'Hon. Patricia Reyes',
      court: 'U.S. District Court, N.D. California',
      filingDate: past(90),
      courtDates: [
        { title: 'Preliminary Hearing', date: future(5), time: '9:00 AM', location: 'Courtroom 4B', type: 'hearing' },
        { title: 'Discovery Deadline', date: future(30), time: '5:00 PM', location: 'N/A', type: 'other' },
        { title: 'Trial Date', date: future(90), time: '10:00 AM', location: 'Courtroom 4B', type: 'trial' },
      ],
      deadlines: [
        { title: 'File Motion for Summary Judgment', dueDate: future(15), description: 'Prepare and file MSJ brief', isCompleted: false },
        { title: 'Expert Witness Disclosure', dueDate: future(7), description: 'Submit list of expert witnesses', isCompleted: false },
        { title: 'Document Production', dueDate: past(5), description: 'Produce requested documents', isCompleted: true },
      ],
      notes: [
        { content: 'Client confirmed the patent was filed in 2019. Need to gather all licensing agreements.', author: users[0]._id },
        { content: 'Expert witness Dr. Kim available for deposition on the 15th. Confirm availability.', author: users[0]._id },
      ],
      createdBy: users[0]._id,
    },
    {
      caseNumber: 'LCM-2026-10002',
      title: 'Johnson - DUI Defense',
      description: 'Client charged with DUI following traffic stop on Highway 101. Breathalyzer reading of 0.09%. Challenging the validity of the test.',
      status: 'active',
      priority: 'urgent',
      type: 'criminal',
      client: clients[1]._id,
      assignedLawyer: users[1]._id,
      assistants: [],
      opposingCounsel: 'District Attorney Office',
      judge: 'Hon. Mark Thompson',
      court: 'Los Angeles Superior Court',
      filingDate: past(30),
      courtDates: [
        { title: 'Arraignment', date: past(20), time: '9:00 AM', location: 'Courtroom 12A', type: 'hearing', isCompleted: true },
        { title: 'Preliminary Hearing', date: future(3), time: '2:00 PM', location: 'Courtroom 12A', type: 'hearing' },
      ],
      deadlines: [
        { title: 'File Suppression Motion', dueDate: future(2), description: 'Motion to suppress breathalyzer evidence', isCompleted: false },
        { title: 'Review Police Report', dueDate: past(10), description: 'Analyze police report for inconsistencies', isCompleted: true },
      ],
      notes: [
        { content: 'Breathalyzer device had calibration issues. Obtained maintenance records showing irregular calibrations.', author: users[1]._id },
        { content: 'Client has no prior criminal record. Strong case for dismissal or reduced charges.', author: users[1]._id },
      ],
      createdBy: users[0]._id,
    },
    {
      caseNumber: 'LCM-2026-10003',
      title: 'Santos - Divorce Proceedings',
      description: 'Uncontested divorce case. Parties have agreed on most terms. Property division and child custody arrangements need to be finalized.',
      status: 'pending',
      priority: 'medium',
      type: 'family',
      client: clients[2]._id,
      assignedLawyer: users[2]._id,
      filingDate: past(15),
      courtDates: [
        { title: 'Mediation Session', date: future(10), time: '11:00 AM', location: 'ADR Center, Suite 200', type: 'mediation' },
      ],
      deadlines: [
        { title: 'Property Settlement Agreement', dueDate: future(20), description: 'Finalize marital property division agreement', isCompleted: false },
        { title: 'Custody Agreement Draft', dueDate: future(25), description: 'Draft child custody terms', isCompleted: false },
      ],
      notes: [
        { content: 'Both parties are cooperative. Expect this to resolve without trial.', author: users[2]._id },
      ],
      createdBy: users[0]._id,
    },
    {
      caseNumber: 'LCM-2026-10004',
      title: 'Chen - Employment Discrimination',
      description: 'Client alleges wrongful termination based on national origin discrimination. Terminated after 5 years with company despite positive performance reviews.',
      status: 'active',
      priority: 'high',
      type: 'employment',
      client: clients[3]._id,
      assignedLawyer: users[1]._id,
      filingDate: past(60),
      courtDates: [
        { title: 'EEOC Mediation', date: future(14), time: '1:00 PM', location: 'EEOC Office, Suite 1500', type: 'mediation' },
      ],
      deadlines: [
        { title: 'EEOC Right-to-Sue Letter Request', dueDate: future(4), description: 'Request right-to-sue letter from EEOC', isCompleted: false },
        { title: 'Collect Performance Reviews', dueDate: past(15), description: 'Obtain all performance review records', isCompleted: true },
      ],
      notes: [
        { content: 'Client has documented 5 years of excellent performance reviews. Manager made discriminatory comments on record.', author: users[1]._id },
        { content: 'Two witnesses willing to testify about discriminatory workplace culture.', author: users[1]._id },
      ],
      createdBy: users[0]._id,
    },
    {
      caseNumber: 'LCM-2026-10005',
      title: 'Global Ventures - Real Estate Acquisition',
      description: 'Commercial real estate transaction for acquisition of office complex in downtown San Jose. Due diligence and contract review needed.',
      status: 'closed',
      priority: 'low',
      type: 'real_estate',
      client: clients[4]._id,
      assignedLawyer: users[0]._id,
      filingDate: past(120),
      closedDate: past(10),
      deadlines: [
        { title: 'Close Escrow', dueDate: past(10), description: 'Complete property transfer', isCompleted: true },
        { title: 'Title Insurance', dueDate: past(20), description: 'Secure title insurance policy', isCompleted: true },
      ],
      notes: [
        { content: 'Transaction completed successfully. Property transferred to client on schedule.', author: users[0]._id },
      ],
      createdBy: users[0]._id,
    },
    {
      caseNumber: 'LCM-2026-10006',
      title: 'Johnson - Business Contract Dispute',
      description: 'Client disputes breach of service contract by former vendor. Vendor failed to deliver agreed software customizations causing business losses.',
      status: 'pending',
      priority: 'medium',
      type: 'corporate',
      client: clients[1]._id,
      assignedLawyer: users[0]._id,
      filingDate: past(45),
      deadlines: [
        { title: 'Send Demand Letter', dueDate: future(3), description: 'Formal demand for contract performance', isCompleted: false },
        { title: 'Calculate Damages', dueDate: future(10), description: 'Quantify business losses for claim', isCompleted: false },
      ],
      notes: [
        { content: 'Client estimates $75,000 in losses due to vendor failure. Gathering documentation.', author: users[0]._id },
      ],
      createdBy: users[0]._id,
    },
  ]);

  console.log('Cases seeded: 6');
  console.log('\n=== SEED COMPLETE ===');
  console.log('Login credentials:');
  console.log('  Admin:     admin@lexfirm.com / password123');
  console.log('  Lawyer:    james@lexfirm.com / password123');
  console.log('  Lawyer:    elena@lexfirm.com / password123');
  console.log('  Assistant: marcus@lexfirm.com / password123');

  await mongoose.disconnect();
  process.exit(0);
};

seed().catch(err => {
  console.error('Seed error:', err);
  process.exit(1);
});
