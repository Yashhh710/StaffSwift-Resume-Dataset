import itertools
import os
import unittest
from types import SimpleNamespace
from unittest.mock import patch

os.environ['DATABASE_URL'] = 'sqlite://'
os.environ['JWT_SECRET_KEY'] = 'ai-job-tools-test-secret-long-enough'
os.environ['RATELIMIT_STORAGE_URI'] = 'memory://'

from backend.app import app


class AiJobToolsTests(unittest.TestCase):
    addresses = itertools.count(10)

    def setUp(self):
        app.config.update(TESTING=True)
        self.client = app.test_client()
        self.client.environ_base['REMOTE_ADDR'] = f'192.0.2.{next(self.addresses)}'

    def test_job_description_uses_only_validated_role_context(self):
        result = {
            'overview': 'Support customers.',
            'responsibilities': ['Resolve service issues.'],
            'required_qualifications': ['CRM experience.'],
            'preferred_qualifications': [],
            'skills': ['CRM'],
            'experience_requirements': 'One year.',
        }
        provider = patch('groq.Groq')
        groq_class = provider.start()
        groq_class.return_value.chat.completions.create.return_value.choices = [
            SimpleNamespace(message=SimpleNamespace(content=__import__('json').dumps(result)))
        ]
        self.addCleanup(provider.stop)
        with patch.dict(os.environ, {'GROQ_API_KEY': 'unit-test-key'}):
            response = self.client.post('/api/ai/job-tools', json={
                'task': 'job_description',
                'title': 'Customer Support Specialist',
                'required_skills': ['CRM'],
                'candidate_records': [{'email': 'private@example.test'}],
            })
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['result'], result)
        prompt = groq_class.return_value.chat.completions.create.call_args.kwargs['messages'][0]['content']
        self.assertIn('Customer Support Specialist', prompt)
        self.assertNotIn('private@example.test', prompt)
        self.assertNotIn('candidate_records', prompt)

    def test_interview_kit_and_invalid_task(self):
        result = {'questions': [{'question': 'How would you resolve an issue?', 'competency': 'Support', 'follow_up': 'What happened next?'}], 'evaluation_criteria': ['Clear reasoning'], 'inclusivity_note': 'Use consistent criteria.'}
        provider = patch('groq.Groq')
        groq_class = provider.start()
        groq_class.return_value.chat.completions.create.return_value.choices = [
            SimpleNamespace(message=SimpleNamespace(content=__import__('json').dumps(result)))
        ]
        self.addCleanup(provider.stop)
        with patch.dict(os.environ, {'GROQ_API_KEY': 'unit-test-key'}):
            response = self.client.post('/api/ai/job-tools', json={'task': 'interview_kit', 'title': 'Support Associate'})
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.get_json()['result'], result)
        invalid = self.client.post('/api/ai/job-tools', json={'task': [], 'title': 'Role'})
        self.assertEqual(invalid.status_code, 400)

    def test_missing_api_key_returns_configuration_error(self):
        with patch.dict(os.environ, {'GROQ_API_KEY': ''}):
            response = self.client.post('/api/ai/job-tools', json={'task': 'job_description', 'title': 'Support Associate'})
        self.assertEqual(response.status_code, 503)


if __name__ == '__main__':
    unittest.main()
